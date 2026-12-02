import { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConnectionCard } from '@/components/connection-card';
import { DrivePad } from '@/components/drive-pad';
import { ModeSelector } from '@/components/mode-selector';
import { RoverHeader } from '@/components/rover-header';
import { StatusStrip } from '@/components/status-strip';
import {
  checkRoverConnection,
  getErrorMessage,
  RoverHttpError,
  sendDriveMode,
  sendRoverCommand,
} from '@/lib/rover-api';
import type { DriveCommand, DriveMode } from '@/lib/rover-api';

const COMMAND_INTERVAL_MS = 200;
const CONNECTION_TIMEOUT_MS = 3000;
const HEARTBEAT_INTERVAL_MS = 2000;
const HEARTBEAT_TIMEOUT_MS = 1500;
// One slow reply should not drop the session: reconnecting forces manual mode.
const HEARTBEAT_MAX_MISSES = 2;

export default function HomeScreen() {
  const [mode, setMode] = useState<DriveMode>('automatic');
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [isOnline, setIsOnline] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [isChangingMode, setIsChangingMode] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);
  // Mirrors activeCommandRef for display; the ref stays the source of truth for timing.
  const [heldCommand, setHeldCommand] = useState<DriveCommand | null>(null);
  const manualControlsDisabled = mode !== 'manual' || !isOnline || isChangingMode;
  const isOnlineRef = useRef(false);
  const activeCommandRef = useRef<DriveCommand | null>(null);
  const commandSessionRef = useRef(0);
  const commandTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingCommandRef = useRef<Promise<void> | null>(null);

  const updateOnlineState = useCallback((online: boolean) => {
    isOnlineRef.current = online;
    setIsOnline(online);
  }, []);

  const handleConnectionCheck = useCallback(async () => {
    setIsCheckingConnection(true);
    setConnectionMessage(null);

    try {
      await checkRoverConnection(CONNECTION_TIMEOUT_MS);
    } catch (error) {
      updateOnlineState(false);
      setMode('automatic');
      setConnectionMessage(getErrorMessage(error));
      setIsCheckingConnection(false);
      return;
    }

    // Take manual control as soon as the rover answers. The app only goes online
    // once the rover confirms, so the selected mode always matches the rover.
    try {
      await sendDriveMode('manual');
      setMode('manual');
      updateOnlineState(true);
    } catch (error) {
      updateOnlineState(false);
      setMode('automatic');
      setConnectionMessage(
        `B-0-1 responded, but could not switch to manual mode: ${getErrorMessage(error)}`,
      );
    } finally {
      setIsCheckingConnection(false);
    }
  }, [updateOnlineState]);

  const sendHeldCommand = useCallback(
    async (command: DriveCommand, session: number) => {
      if (
        !isOnlineRef.current ||
        activeCommandRef.current !== command ||
        commandSessionRef.current !== session ||
        pendingCommandRef.current
      ) {
        return;
      }

      const request = sendRoverCommand(command);
      pendingCommandRef.current = request;

      try {
        await request;
      } catch (error) {
        if (error instanceof RoverHttpError) {
          setConnectionMessage(`Rover rejected ${command}: ${error.message}`);
        } else {
          updateOnlineState(false);
          setConnectionMessage(
            `Connection lost while sending ${command}: ${getErrorMessage(error)}. The rover watchdog should stop the motors.`,
          );
        }
        activeCommandRef.current = null;
        setHeldCommand(null);
        commandSessionRef.current += 1;
        if (commandTimerRef.current) {
          clearInterval(commandTimerRef.current);
          commandTimerRef.current = null;
        }
      } finally {
        if (pendingCommandRef.current === request) {
          pendingCommandRef.current = null;
        }
      }
    },
    [updateOnlineState],
  );

  const startMovement = useCallback(
    (command: DriveCommand) => {
      if (!isOnlineRef.current || mode !== 'manual') return;

      if (commandTimerRef.current) clearInterval(commandTimerRef.current);
      const session = ++commandSessionRef.current;
      activeCommandRef.current = command;
      setHeldCommand(command);
      void sendHeldCommand(command, session);
      commandTimerRef.current = setInterval(() => {
        void sendHeldCommand(command, session);
      }, COMMAND_INTERVAL_MS);
    },
    [mode, sendHeldCommand],
  );

  const stopMovement = useCallback(async () => {
    activeCommandRef.current = null;
    setHeldCommand(null);
    const stopSession = ++commandSessionRef.current;
    if (commandTimerRef.current) {
      clearInterval(commandTimerRef.current);
      commandTimerRef.current = null;
    }

    const pendingCommand = pendingCommandRef.current;
    if (pendingCommand) await pendingCommand.catch(() => undefined);
    if (commandSessionRef.current !== stopSession || activeCommandRef.current) return false;

    const request = sendRoverCommand('stop');
    pendingCommandRef.current = request;
    try {
      await request;
      return true;
    } catch (error) {
      if (error instanceof RoverHttpError) {
        setConnectionMessage(`Rover rejected stop: ${error.message}`);
      } else {
        updateOnlineState(false);
        setConnectionMessage(`Could not send stop: ${getErrorMessage(error)}.`);
      }
      return false;
    } finally {
      if (pendingCommandRef.current === request) {
        pendingCommandRef.current = null;
      }
    }
  }, [updateOnlineState]);

  const switchDriveMode = useCallback(
    async (nextMode: DriveMode) => {
      if (!isOnlineRef.current || isChangingMode || mode === nextMode) return;

      setIsChangingMode(true);
      setConnectionMessage(null);

      try {
        if (activeCommandRef.current && !(await stopMovement())) return;

        await sendDriveMode(nextMode);
        setMode(nextMode);
      } catch (error) {
        if (!(error instanceof RoverHttpError)) {
          updateOnlineState(false);
        }
        setConnectionMessage(
          `Could not switch to ${nextMode} mode: ${getErrorMessage(error)}`,
        );
      } finally {
        setIsChangingMode(false);
      }
    },
    [isChangingMode, mode, stopMovement, updateOnlineState],
  );

  useEffect(() => {
    if (!isOnline || isChangingMode) return;

    let cancelled = false;
    let inFlight = false;
    let misses = 0;

    const timer = setInterval(() => {
      // Held commands and stops already prove the link, so don't compete with them.
      if (inFlight || activeCommandRef.current || pendingCommandRef.current) return;

      inFlight = true;
      void (async () => {
        try {
          await checkRoverConnection(HEARTBEAT_TIMEOUT_MS);
          misses = 0;
        } catch (error) {
          if (cancelled || activeCommandRef.current) return;

          misses += 1;
          if (misses >= HEARTBEAT_MAX_MISSES) {
            updateOnlineState(false);
            setConnectionMessage(`Lost connection to B-0-1: ${getErrorMessage(error)}`);
          }
        } finally {
          inFlight = false;
        }
      })();
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isOnline, isChangingMode, updateOnlineState]);

  useEffect(
    () => () => {
      if (commandTimerRef.current) clearInterval(commandTimerRef.current);
      if (activeCommandRef.current) {
        const pendingCommand = pendingCommandRef.current;
        void (async () => {
          if (pendingCommand) await pendingCommand.catch(() => undefined);
          try {
            await sendRoverCommand('stop');
          } catch (error) {
            console.error('Failed to send stop while leaving the drive screen:', error);
          }
        })();
      }
    },
    [],
  );

  return (
    <SafeAreaView className="flex-1 bg-canvas-light dark:bg-canvas-dark">
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="mx-auto w-full max-w-[560px] gap-5 px-5 pb-10 pt-4">
          <RoverHeader />
          <StatusStrip
            isOnline={isOnline}
            mode={mode}
            isChangingMode={isChangingMode}
            heldCommand={heldCommand}
          />
          {!isOnline ? (
            <ConnectionCard
              isConnecting={isCheckingConnection}
              message={connectionMessage}
              onConnect={() => void handleConnectionCheck()}
            />
          ) : null}
          <ModeSelector
            mode={mode}
            isOnline={isOnline}
            isChanging={isChangingMode}
            message={connectionMessage}
            onSelect={(nextMode) => void switchDriveMode(nextMode)}
          />
          <DrivePad
            isOnline={isOnline}
            mode={mode}
            disabled={manualControlsDisabled}
            heldCommand={heldCommand}
            onMovementStart={startMovement}
            onMovementEnd={stopMovement}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

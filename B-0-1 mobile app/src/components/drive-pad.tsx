import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Square } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { PulseDot } from '@/components/pulse-dot';
import { useThemeColors } from '@/hooks/use-theme-colors';
import type { DriveCommand, DriveMode } from '@/lib/rover-api';

const DECK_SIZE = 272;
const RING_SIZE = 190;

type DrivePadProps = {
  isOnline: boolean;
  mode: DriveMode;
  /** True whenever the rover cannot accept manual commands. */
  disabled: boolean;
  heldCommand: DriveCommand | null;
  onMovementStart: (command: DriveCommand) => void;
  onMovementEnd: () => void;
};

export function DrivePad({
  isOnline,
  mode,
  disabled,
  heldCommand,
  onMovementStart,
  onMovementEnd,
}: DrivePadProps) {
  const { colors } = useThemeColors();

  const hint = !isOnline
    ? 'Connect to B-0-1 to drive.'
    : mode === 'automatic'
      ? 'B-0-1 is driving itself. Switch to Manual to take over.'
      : 'Hold a direction to drive. Release to stop.';

  const key = (command: DriveCommand, label: string, icon: LucideIcon) => (
    <DriveKey
      command={command}
      label={label}
      icon={icon}
      disabled={disabled}
      held={heldCommand === command}
      onMovementStart={onMovementStart}
      onMovementEnd={onMovementEnd}
    />
  );

  return (
    <View className="gap-5 rounded-3xl border border-stroke-light bg-surface-light p-4 pt-5 dark:border-stroke-dark dark:bg-surface-dark">
      <View className="flex-row items-center justify-between px-1">
        <Text className="text-[11px] font-bold uppercase tracking-[2px] text-muted-light dark:text-muted-dark">
          Manual control
        </Text>
        <View
          className={`rounded-full px-2.5 py-1 ${
            disabled
              ? 'bg-raised-light dark:bg-raised-dark'
              : 'bg-accent-light/10 dark:bg-accent-dark/15'
          }`}>
          <Text
            className={`text-[11px] font-bold uppercase tracking-[1px] ${
              disabled
                ? 'text-muted-light dark:text-muted-dark'
                : 'text-accent-light dark:text-accent-dark'
            }`}>
            {disabled ? 'Locked' : 'Ready'}
          </Text>
        </View>
      </View>

      <View className="items-center">
        <View
          className={`items-center justify-center border border-stroke-light bg-raised-light dark:border-stroke-dark dark:bg-raised-dark ${
            disabled ? 'opacity-60' : ''
          }`}
          style={{ width: DECK_SIZE, height: DECK_SIZE, borderRadius: DECK_SIZE / 2 }}>
          <View
            className="pointer-events-none absolute border border-stroke-light dark:border-stroke-dark"
            style={{ width: RING_SIZE, height: RING_SIZE, borderRadius: RING_SIZE / 2 }}
          />
          <View className="gap-2.5">
            <View className="flex-row justify-center">{key('forward', 'Forward', ChevronUp)}</View>
            <View className="flex-row items-center gap-2.5">
              {key('left', 'Left', ChevronLeft)}
              <View className="h-[72px] w-[72px] items-center justify-center">
                <View className="h-14 w-14 items-center justify-center rounded-full border border-stroke-light bg-canvas-light dark:border-stroke-dark dark:bg-canvas-dark">
                  <PulseDot
                    color={disabled ? colors['idle-ink'] : colors.accent}
                    pulsing={!disabled && heldCommand === null}
                    size={10}
                  />
                </View>
              </View>
              {key('right', 'Right', ChevronRight)}
            </View>
            <View className="flex-row justify-center">{key('backward', 'Reverse', ChevronDown)}</View>
          </View>
        </View>
      </View>

      <View className="gap-3">
        <Pressable
          accessibilityLabel="Stop B-0-1"
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          className={`min-h-14 flex-row items-center justify-center gap-2.5 rounded-2xl active:opacity-80 ${
            disabled ? 'bg-idle-light dark:bg-idle-dark' : 'bg-danger-light dark:bg-danger-dark'
          }`}
          disabled={disabled}
          onPress={onMovementEnd}>
          <Square
            color={disabled ? colors['idle-ink'] : colors['danger-ink']}
            fill={disabled ? colors['idle-ink'] : colors['danger-ink']}
            size={13}
          />
          <Text
            className={`text-[15px] font-extrabold tracking-[3px] ${
              disabled
                ? 'text-idle-ink-light dark:text-idle-ink-dark'
                : 'text-danger-ink-light dark:text-danger-ink-dark'
            }`}>
            STOP
          </Text>
        </Pressable>
        <Text className="text-center text-xs leading-[18px] text-muted-light dark:text-muted-dark">
          {hint}
        </Text>
      </View>
    </View>
  );
}

function DriveKey({
  command,
  label,
  icon: Icon,
  disabled,
  held,
  onMovementStart,
  onMovementEnd,
}: {
  command: DriveCommand;
  label: string;
  icon: LucideIcon;
  disabled: boolean;
  held: boolean;
  onMovementStart: (command: DriveCommand) => void;
  onMovementEnd: () => void;
}) {
  const { colors, isDark } = useThemeColors();

  let glow: string | undefined;
  if (!disabled) {
    if (held) {
      glow = isDark ? '0 0 28px rgba(52, 211, 153, 0.8)' : '0 0 22px rgba(4, 120, 87, 0.6)';
    } else {
      glow = isDark ? '0 0 16px rgba(52, 211, 153, 0.3)' : '0 6px 14px rgba(4, 120, 87, 0.25)';
    }
  }

  return (
    <Pressable
      accessibilityLabel={`${label} B-0-1 control`}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={`h-[72px] w-[72px] items-center justify-center rounded-3xl ${
        disabled ? 'bg-idle-light dark:bg-idle-dark' : 'bg-accent-light dark:bg-accent-dark'
      }`}
      disabled={disabled}
      style={{ boxShadow: glow, transform: [{ scale: held ? 0.93 : 1 }] }}
      onPressIn={() => onMovementStart(command)}
      onPressOut={onMovementEnd}>
      <Icon
        color={disabled ? colors['idle-ink'] : colors['accent-ink']}
        size={32}
        strokeWidth={2.75}
      />
    </Pressable>
  );
}

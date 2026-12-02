import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { PulseDot } from '@/components/pulse-dot';
import { useThemeColors } from '@/hooks/use-theme-colors';
import type { DriveCommand, DriveMode } from '@/lib/rover-api';

const COMMAND_LABELS: Record<DriveCommand, string> = {
  forward: 'Forward',
  backward: 'Reverse',
  left: 'Left',
  right: 'Right',
};

type StatusStripProps = {
  isOnline: boolean;
  mode: DriveMode;
  isChangingMode: boolean;
  heldCommand: DriveCommand | null;
};

/** Live readout of the link, the drive mode, and the command being sent. */
export function StatusStrip({ isOnline, mode, isChangingMode, heldCommand }: StatusStripProps) {
  const { colors } = useThemeColors();

  let modeValue = '—';
  let driveValue = '—';
  if (isOnline) {
    modeValue = isChangingMode ? 'Switching…' : mode === 'manual' ? 'Manual' : 'Automatic';
    driveValue =
      mode === 'automatic' ? 'Auto' : heldCommand ? COMMAND_LABELS[heldCommand] : 'Idle';
  }

  return (
    <View
      accessibilityLabel={`Rover ${isOnline ? 'online' : 'offline'}. Mode ${modeValue}. Drive ${driveValue}.`}
      accessible
      className="flex-row rounded-3xl border border-stroke-light bg-surface-light dark:border-stroke-dark dark:bg-surface-dark">
      <Cell label="Link">
        <PulseDot color={isOnline ? colors.accent : colors['idle-ink']} pulsing={isOnline} />
        <Value highlighted={isOnline}>{isOnline ? 'Online' : 'Offline'}</Value>
      </Cell>
      <Cell label="Mode" divided>
        <Value>{modeValue}</Value>
      </Cell>
      <Cell label="Drive" divided>
        <Value highlighted={heldCommand !== null}>{driveValue}</Value>
      </Cell>
    </View>
  );
}

function Cell({
  label,
  divided = false,
  children,
}: {
  label: string;
  divided?: boolean;
  children: ReactNode;
}) {
  return (
    <View
      className={`flex-1 gap-1 px-3.5 py-3 ${
        divided ? 'border-l border-stroke-light dark:border-stroke-dark' : ''
      }`}>
      <Text className="text-[10px] font-bold uppercase tracking-[1.5px] text-muted-light dark:text-muted-dark">
        {label}
      </Text>
      <View className="flex-row items-center gap-2">{children}</View>
    </View>
  );
}

function Value({ highlighted = false, children }: { highlighted?: boolean; children: string }) {
  return (
    <Text
      className={`flex-shrink text-sm font-bold ${
        highlighted
          ? 'text-accent-light dark:text-accent-dark'
          : 'text-ink-light dark:text-ink-dark'
      }`}
      numberOfLines={1}>
      {children}
    </Text>
  );
}

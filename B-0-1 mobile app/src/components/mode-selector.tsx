import { Bot, Gamepad2 } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '@/hooks/use-theme-colors';
import type { DriveMode } from '@/lib/rover-api';

const OPTIONS = [
  { mode: 'manual', label: 'Manual', caption: 'You drive', icon: Gamepad2 },
  { mode: 'automatic', label: 'Automatic', caption: 'Rover drives itself', icon: Bot },
] as const;

type ModeSelectorProps = {
  mode: DriveMode;
  isOnline: boolean;
  isChanging: boolean;
  message: string | null;
  onSelect: (mode: DriveMode) => void;
};

export function ModeSelector({ mode, isOnline, isChanging, message, onSelect }: ModeSelectorProps) {
  const { colors } = useThemeColors();
  const disabled = !isOnline || isChanging;

  return (
    <View className="gap-3">
      <Text className="px-1 text-[11px] font-bold uppercase tracking-[2px] text-muted-light dark:text-muted-dark">
        Drive mode
      </Text>
      <View accessibilityRole="radiogroup" className="flex-row gap-3">
        {OPTIONS.map(({ mode: option, label, caption, icon: Icon }) => {
          // The rover's mode is unknown while offline, so nothing is shown as selected.
          const isSelected = isOnline && mode === option;

          return (
            <Pressable
              key={option}
              accessibilityLabel={`${label} mode. ${caption}.`}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected, disabled }}
              className={`flex-1 gap-2.5 rounded-3xl border p-4 ${
                isSelected
                  ? 'border-accent-light bg-accent-light dark:border-accent-dark dark:bg-accent-dark'
                  : 'border-stroke-light bg-surface-light dark:border-stroke-dark dark:bg-surface-dark'
              } ${!isOnline ? 'opacity-50' : ''} ${disabled || isSelected ? '' : 'active:opacity-70'}`}
              disabled={disabled}
              onPress={() => onSelect(option)}>
              <Icon
                color={isSelected ? colors['accent-ink'] : colors.muted}
                size={22}
                strokeWidth={2.25}
              />
              <View>
                <Text
                  className={`text-[15px] font-bold ${
                    isSelected
                      ? 'text-accent-ink-light dark:text-accent-ink-dark'
                      : 'text-ink-light dark:text-ink-dark'
                  }`}>
                  {label}
                </Text>
                <Text
                  className={`mt-0.5 text-xs ${
                    isSelected
                      ? 'text-accent-ink-light/80 dark:text-accent-ink-dark/80'
                      : 'text-muted-light dark:text-muted-dark'
                  }`}>
                  {caption}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {isOnline && message ? (
        <Text
          accessibilityRole="alert"
          className="px-1 text-sm font-medium leading-5 text-red-700 dark:text-red-300">
          {message}
        </Text>
      ) : null}
    </View>
  );
}

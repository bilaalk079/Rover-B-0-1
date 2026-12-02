import { Moon, Sun } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { Pressable, Text, View } from 'react-native';

import { RoverMark } from '@/components/rover-mark';
import { useThemeColors } from '@/hooks/use-theme-colors';

export function RoverHeader() {
  const { setColorScheme } = useColorScheme();
  const { colors, isDark } = useThemeColors();
  const ThemeIcon = isDark ? Sun : Moon;

  return (
    <View className="flex-row items-center gap-3">
      <RoverMark size={48} />
      <View className="flex-1">
        <Text className="text-2xl font-extrabold tracking-tight text-ink-light dark:text-ink-dark">
          B-0-1
        </Text>
        <Text className="text-[11px] font-bold uppercase tracking-[2px] text-muted-light dark:text-muted-dark">
          Rover control
        </Text>
      </View>
      <Pressable
        accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} appearance`}
        accessibilityRole="button"
        className="h-11 w-11 items-center justify-center rounded-full border border-stroke-light bg-surface-light active:opacity-70 dark:border-stroke-dark dark:bg-surface-dark"
        onPress={() => setColorScheme(isDark ? 'light' : 'dark')}>
        <ThemeIcon color={colors.ink} size={19} strokeWidth={2.25} />
      </Pressable>
    </View>
  );
}

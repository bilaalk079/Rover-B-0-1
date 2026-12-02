import { useColorScheme } from 'nativewind';

import palette from '@/constants/palette';

type Token = keyof typeof palette;

/** Raw colour values for the active scheme, for props that cannot take a class name. */
export function useThemeColors() {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';

  const colors = {} as Record<Token, string>;
  for (const token of Object.keys(palette) as Token[]) {
    colors[token] = palette[token][scheme];
  }

  return { colors, isDark: scheme === 'dark' };
}

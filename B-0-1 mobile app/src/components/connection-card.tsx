import { WifiOff } from 'lucide-react-native';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { ROVER_HOST, ROVER_NETWORK_NAME } from '@/lib/rover-api';

const monoFont = Platform.select({ ios: 'Menlo', default: 'monospace' });

type ConnectionCardProps = {
  isConnecting: boolean;
  message: string | null;
  onConnect: () => void;
};

export function ConnectionCard({ isConnecting, message, onConnect }: ConnectionCardProps) {
  const { colors } = useThemeColors();

  return (
    <View className="gap-4 rounded-3xl border border-stroke-light bg-surface-light p-5 dark:border-stroke-dark dark:bg-surface-dark">
      <View className="flex-row items-center gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-2xl bg-raised-light dark:bg-raised-dark">
          <WifiOff color={colors.muted} size={20} strokeWidth={2.25} />
        </View>
        <View className="flex-1">
          <Text className="text-[17px] font-bold text-ink-light dark:text-ink-dark">
            Not connected
          </Text>
          <Text
            className="mt-0.5 text-xs text-muted-light dark:text-muted-dark"
            style={{ fontFamily: monoFont }}>
            {ROVER_HOST}
          </Text>
        </View>
      </View>

      <Text className="text-sm leading-5 text-muted-light dark:text-muted-dark">
        Join the{' '}
        <Text className="font-bold text-ink-light dark:text-ink-dark">{ROVER_NETWORK_NAME}</Text>{' '}
        Wi-Fi network on this phone, then connect. B-0-1 hands you manual control as soon as it
        answers.
      </Text>

      {message ? (
        <View className="rounded-2xl bg-danger-light/10 px-3.5 py-3 dark:bg-danger-dark/10">
          <Text
            accessibilityRole="alert"
            className="text-sm font-medium leading-5 text-red-700 dark:text-red-300">
            {message}
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy: isConnecting, disabled: isConnecting }}
        className={`min-h-[52px] flex-row items-center justify-center gap-2.5 rounded-2xl bg-accent-light active:opacity-80 dark:bg-accent-dark ${
          isConnecting ? 'opacity-70' : ''
        }`}
        disabled={isConnecting}
        onPress={onConnect}>
        {isConnecting ? <ActivityIndicator color={colors['accent-ink']} size="small" /> : null}
        <Text className="text-[15px] font-bold text-accent-ink-light dark:text-accent-ink-dark">
          {isConnecting ? 'Connecting…' : 'Connect to B-0-1'}
        </Text>
      </Pressable>
    </View>
  );
}

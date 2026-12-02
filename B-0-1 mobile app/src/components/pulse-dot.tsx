import { View } from 'react-native';
import Animated from 'react-native-reanimated';

const ripple = {
  from: { opacity: 0.6, transform: [{ scale: 1 }] },
  to: { opacity: 0, transform: [{ scale: 2.8 }] },
};

type PulseDotProps = {
  color: string;
  /** Ripples outward while true; a plain dot otherwise. */
  pulsing: boolean;
  size?: number;
};

export function PulseDot({ color, pulsing, size = 8 }: PulseDotProps) {
  const dot = { width: size, height: size, borderRadius: size / 2, backgroundColor: color };

  return (
    <View style={{ width: size, height: size }}>
      {pulsing ? (
        <Animated.View
          style={[
            dot,
            {
              position: 'absolute',
              animationName: ripple,
              animationDuration: '1600ms',
              animationTimingFunction: 'ease-out',
              animationIterationCount: 'infinite',
            },
          ]}
        />
      ) : null}
      <View style={dot} />
    </View>
  );
}

import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const EMERALD = '#34D399';

/** The app icon as a vector tile. Mirrors assets/images/icon.svg. */
export function RoverMark({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Defs>
        <LinearGradient id="mark-bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#14503A" />
          <Stop offset="1" stopColor="#04130B" />
        </LinearGradient>
        <LinearGradient id="mark-wheel" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={EMERALD} />
          <Stop offset="1" stopColor="#059669" />
        </LinearGradient>
      </Defs>
      <Rect width="1024" height="1024" rx="260" fill="url(#mark-bg)" />
      {/* Slightly larger than on the launcher icon: fine detail is lost at header size. */}
      <G transform="translate(512 534) scale(1.18)">
        <Path
          d="M -85.2 -231.7 A 104 104 0 0 1 85.2 -231.7"
          fill="none"
          stroke={EMERALD}
          strokeWidth="18"
          strokeLinecap="round"
          opacity="0.5"
        />
        <Path
          d="M -54.1 -209.9 A 66 66 0 0 1 54.1 -209.9"
          fill="none"
          stroke={EMERALD}
          strokeWidth="18"
          strokeLinecap="round"
        />
        <Line x1="0" y1="-60" x2="0" y2="-150" stroke="#E8F0EB" strokeWidth="18" strokeLinecap="round" />
        <Circle cx="0" cy="-172" r="28" fill={EMERALD} />
        <Rect x="-200" y="90" width="400" height="40" fill="#065F46" />
        <Rect x="-290" y="-20" width="100" height="260" rx="40" fill="url(#mark-wheel)" />
        <Rect x="190" y="-20" width="100" height="260" rx="40" fill="url(#mark-wheel)" />
        <Rect x="-160" y="-60" width="320" height="250" rx="60" fill="#F4F8F5" />
        <Rect x="-120" y="-15" width="240" height="100" rx="50" fill="#04130B" />
        <Circle cx="-50" cy="35" r="24" fill={EMERALD} />
        <Circle cx="50" cy="35" r="24" fill={EMERALD} />
      </G>
    </Svg>
  );
}

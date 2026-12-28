import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

interface LogoMarkProps {
  size?: number;
}

export function LogoMark({ size = 32 }: LogoMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Defs>
        <LinearGradient id="cs-grad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#3b82f6" />
          <Stop offset="1" stopColor="#1d4ed8" />
        </LinearGradient>
      </Defs>
      <Rect width="32" height="32" rx="8" fill="url(#cs-grad)" />
      <Path
        d="M8 22.5L13.5 17L17.5 21L24 10.5"
        stroke="#ffffff"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="24" cy="10.5" r="2.25" fill="#ffffff" />
      <Rect x="8" y="8" width="6" height="6" rx="1.5" stroke="#ffffff" strokeWidth={2} fill="none" />
    </Svg>
  );
}

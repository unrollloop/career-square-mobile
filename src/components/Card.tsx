import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { GlassCard } from "./GlassCard";

interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  highlight?: boolean;
}

export function Card({ children, style, padded = true, highlight = false }: CardProps) {
  return (
    <GlassCard style={style} padded={padded} highlight={highlight}>
      {children}
    </GlassCard>
  );
}

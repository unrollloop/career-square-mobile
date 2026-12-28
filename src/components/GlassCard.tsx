import type { ReactNode } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../theme/ThemeContext";
import { radius, spacing } from "../theme/tokens";

interface GlassCardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  padded?: boolean;
  intensity?: number;
  highlight?: boolean;
  rounded?: keyof typeof radius;
}

/**
 * Apple-inspired frosted glass surface with BlurView, soft specular border,
 * and subtle top sheen gradient.
 */
export function GlassCard({
  children,
  style,
  contentStyle,
  padded = true,
  intensity,
  highlight = false,
  rounded = "lg",
}: GlassCardProps) {
  const { isDark, colors } = useTheme();
  const r = radius[rounded];
  const blurIntensity = intensity ?? (isDark ? 38 : 48);

  const borderColor = highlight
    ? isDark
      ? "rgba(96,165,250,0.55)"
      : "rgba(37,99,235,0.38)"
    : isDark
      ? "rgba(255,255,255,0.11)"
      : "rgba(255,255,255,0.72)";

  const outerBorder = isDark
    ? "rgba(255,255,255,0.06)"
    : "rgba(24,24,27,0.07)";

  const sheenColors: [string, string] = isDark
    ? ["rgba(255,255,255,0.07)", "rgba(255,255,255,0.01)"]
    : ["rgba(255,255,255,0.78)", "rgba(255,255,255,0.44)"];

  return (
    <View
      style={[
        styles.outer,
        {
          borderRadius: r,
          borderColor: highlight ? borderColor : outerBorder,
          shadowColor: highlight ? colors.accent : "#000000",
          shadowOpacity: isDark ? 0.35 : 0.08,
        },
        style,
      ]}
    >
      <BlurView
        intensity={Platform.OS === "android" ? Math.min(blurIntensity, 28) : blurIntensity}
        tint={isDark ? "dark" : "light"}
        style={[styles.blur, { borderRadius: r }]}
      >
        <LinearGradient
          colors={sheenColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.4, y: 1 }}
          style={[
            styles.inner,
            {
              borderRadius: r,
              borderColor,
              padding: padded ? spacing[4] : 0,
            },
            contentStyle,
          ]}
        >
          {children}
        </LinearGradient>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 4,
  },
  blur: {
    overflow: "hidden",
  },
  inner: {
    borderWidth: StyleSheet.hairlineWidth,
  },
});

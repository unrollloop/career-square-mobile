import type { ReactNode } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius } from "../theme/tokens";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Badge({ label, tone = "neutral", icon, style }: BadgeProps) {
  const { colors } = useTheme();

  const paletteMap: Record<BadgeTone, { bg: string; fg: string; border: string }> = {
    neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary, border: colors.border },
    accent: { bg: colors.accentSoft, fg: colors.accentText, border: "transparent" },
    success: { bg: colors.successSoft, fg: colors.success, border: "transparent" },
    warning: { bg: colors.warningSoft, fg: colors.warning, border: "transparent" },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: "transparent" },
    info: { bg: colors.infoSoft, fg: colors.info, border: "transparent" },
  };

  const t = paletteMap[tone];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: t.bg,
          borderColor: t.border,
          borderWidth: tone === "neutral" ? 1 : 0,
        },
        style,
      ]}
    >
      {icon}
      <Text style={[styles.text, { color: t.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function getApplicationStageTone(status: string): BadgeTone {
  switch (status) {
    case "OFFER":
    case "HIRED":
      return "success";
    case "SHORTLISTED":
    case "INTERVIEW":
      return "accent";
    case "SCREENING":
      return "info";
    case "REJECTED":
    case "WITHDRAWN":
      return "danger";
    default:
      return "neutral";
  }
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  text: {
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 14,
  },
});

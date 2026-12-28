import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius } from "../theme/tokens";
import { GlassCard } from "./GlassCard";

export function SkeletonCard() {
  const { isDark } = useTheme();
  const opacity = useRef(new Animated.Value(0.35)).current;
  const blockBg = isDark ? "rgba(255,255,255,0.09)" : "rgba(24,24,27,0.07)";

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.8, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 750, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <GlassCard contentStyle={styles.content}>
      <Animated.View style={[styles.row, { opacity }]}>
        <View style={[styles.avatar, { backgroundColor: blockBg }]} />
        <View style={styles.lines}>
          <View style={[styles.lineShort, { backgroundColor: blockBg }]} />
          <View style={[styles.lineLong, { backgroundColor: blockBg }]} />
        </View>
      </Animated.View>
      <Animated.View style={[styles.chipRow, { opacity }]}>
        <View style={[styles.chip, { backgroundColor: blockBg }]} />
        <View style={[styles.chip, { backgroundColor: blockBg }]} />
        <View style={[styles.chip, { backgroundColor: blockBg }]} />
      </Animated.View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
  },
  lines: {
    flex: 1,
    gap: 8,
  },
  lineShort: {
    width: "40%",
    height: 11,
    borderRadius: 6,
  },
  lineLong: {
    width: "82%",
    height: 15,
    borderRadius: 6,
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    width: 68,
    height: 22,
    borderRadius: radius.full,
  },
});

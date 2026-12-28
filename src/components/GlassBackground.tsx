import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../theme/ThemeContext";

interface GlassBackgroundProps {
  children: ReactNode;
}

/**
 * Ambient liquid-glass canvas with slowly drifting radial-style gradient orbs.
 * Gives frosted BlurView cards real depth and specular refraction.
 */
export function GlassBackground({ children }: GlassBackgroundProps) {
  const { colors, isDark } = useTheme();
  const driftA = useRef(new Animated.Value(0)).current;
  const driftB = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(driftA, {
          toValue: 1,
          duration: 11_000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(driftA, {
          toValue: 0,
          duration: 11_000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(driftB, {
          toValue: 1,
          duration: 14_000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(driftB, {
          toValue: 0,
          duration: 14_000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const loopP = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 8_000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 8_000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loopA.start();
    loopB.start();
    loopP.start();
    return () => {
      loopA.stop();
      loopB.stop();
      loopP.stop();
    };
  }, [driftA, driftB, pulse]);

  const orbATranslateY = driftA.interpolate({ inputRange: [0, 1], outputRange: [0, 34] });
  const orbATranslateX = driftA.interpolate({ inputRange: [0, 1], outputRange: [0, 22] });
  const orbBTranslateY = driftB.interpolate({ inputRange: [0, 1], outputRange: [0, -30] });
  const orbBTranslateX = driftB.interpolate({ inputRange: [0, 1], outputRange: [0, -18] });
  const orbCScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] });

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.orbTopLeft,
            {
              transform: [{ translateX: orbATranslateX }, { translateY: orbATranslateY }],
            },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? ["rgba(59,130,246,0.32)", "rgba(37,99,235,0.0)"]
                : ["rgba(59,130,246,0.22)", "rgba(147,197,253,0.0)"]
            }
            style={styles.orbFill}
            start={{ x: 0.2, y: 0.2 }}
            end={{ x: 0.9, y: 0.9 }}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.orbRight,
            {
              transform: [{ translateX: orbBTranslateX }, { translateY: orbBTranslateY }],
            },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? ["rgba(99,102,241,0.26)", "rgba(139,92,246,0.0)"]
                : ["rgba(99,102,241,0.18)", "rgba(196,181,253,0.0)"]
            }
            style={styles.orbFill}
            start={{ x: 0.1, y: 0.1 }}
            end={{ x: 0.9, y: 0.9 }}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.orbBottom,
            {
              transform: [{ scale: orbCScale }],
            },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? ["rgba(6,182,212,0.22)", "rgba(37,99,235,0.0)"]
                : ["rgba(14,165,233,0.15)", "rgba(59,130,246,0.0)"]
            }
            style={styles.orbFill}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
        </Animated.View>
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  orbTopLeft: {
    position: "absolute",
    top: -110,
    left: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
    overflow: "hidden",
  },
  orbRight: {
    position: "absolute",
    top: 210,
    right: -120,
    width: 280,
    height: 280,
    borderRadius: 140,
    overflow: "hidden",
  },
  orbBottom: {
    position: "absolute",
    bottom: -100,
    left: 20,
    width: 320,
    height: 320,
    borderRadius: 160,
    overflow: "hidden",
  },
  orbFill: {
    flex: 1,
    borderRadius: 999,
  },
});

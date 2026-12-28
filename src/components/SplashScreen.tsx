import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../theme/ThemeContext";
import { radius } from "../theme/tokens";
import { LogoMark } from "./LogoMark";
import { GlassBackground } from "./GlassBackground";

interface SplashScreenProps {
  visible: boolean;
  onFinish?: () => void;
}

/**
 * Full-screen glassy splash screen featuring the Career Square logo,
 * brand tagline, glowing pulse ring, and animated shimmer loader.
 */
export function SplashScreen({ visible, onFinish }: SplashScreenProps) {
  const { colors, isDark } = useTheme();
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textTranslate = useRef(new Animated.Value(18)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const haloScale = useRef(new Animated.Value(0.85)).current;
  const haloOpacity = useRef(new Animated.Value(0.5)).current;
  const barProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        damping: 12,
        stiffness: 150,
        mass: 0.9,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.timing(textTranslate, {
        toValue: 0,
        duration: 500,
        delay: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 460,
        delay: 180,
        useNativeDriver: true,
      }),
    ]).start();

    const haloLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(haloScale, {
            toValue: 1.35,
            duration: 1400,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(haloOpacity, {
            toValue: 0,
            duration: 1400,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(haloScale, {
            toValue: 0.85,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.timing(haloOpacity, {
            toValue: 0.5,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );

    const barLoop = Animated.loop(
      Animated.timing(barProgress, {
        toValue: 1,
        duration: 1300,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );

    haloLoop.start();
    barLoop.start();

    return () => {
      haloLoop.stop();
      barLoop.stop();
    };
  }, [barProgress, haloOpacity, haloScale, logoOpacity, logoScale, textOpacity, textTranslate]);

  useEffect(() => {
    if (!visible) {
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) onFinish?.();
      });
    }
  }, [containerOpacity, onFinish, visible]);

  const barTranslateX = barProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-110, 190],
  });

  return (
    <Animated.View
      pointerEvents={visible ? "auto" : "none"}
      style={[styles.overlay, { opacity: containerOpacity }]}
    >
      <GlassBackground>
        <View style={styles.center}>
          <View style={styles.logoStage}>
            <Animated.View
              style={[
                styles.halo,
                {
                  borderColor: colors.accent,
                  backgroundColor: isDark
                    ? "rgba(59,130,246,0.16)"
                    : "rgba(37,99,235,0.12)",
                  transform: [{ scale: haloScale }],
                  opacity: haloOpacity,
                },
              ]}
            />
            <Animated.View
              style={[
                styles.logoPlate,
                {
                  backgroundColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(255,255,255,0.72)",
                  borderColor: isDark
                    ? "rgba(255,255,255,0.16)"
                    : "rgba(255,255,255,0.9)",
                  transform: [{ scale: logoScale }],
                  opacity: logoOpacity,
                },
              ]}
            >
              <LogoMark size={64} />
            </Animated.View>
          </View>

          <Animated.View
            style={[
              styles.textBlock,
              {
                opacity: textOpacity,
                transform: [{ translateY: textTranslate }],
              },
            ]}
          >
            <Text style={[styles.brand, { color: colors.textPrimary }]}>
              Career Square
            </Text>
            <Text style={[styles.tagline, { color: colors.textSecondary }]}>
              Find work that fits where you&apos;re going.
            </Text>
          </Animated.View>

          <View
            style={[
              styles.loaderTrack,
              {
                backgroundColor: isDark
                  ? "rgba(255,255,255,0.10)"
                  : "rgba(24,24,27,0.08)",
              },
            ]}
          >
            <Animated.View
              style={[
                styles.loaderShimmer,
                { transform: [{ translateX: barTranslateX }] },
              ]}
            >
              <LinearGradient
                colors={["rgba(59,130,246,0)", "#3b82f6", "#60a5fa", "rgba(59,130,246,0)"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>

          <Animated.Text
            style={[
              styles.attribution,
              { color: colors.textTertiary, opacity: textOpacity },
            ]}
          >
            by Unroll Loop Technologies
          </Animated.Text>
        </View>
      </GlassBackground>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  logoStage: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
  },
  halo: {
    position: "absolute",
    width: 112,
    height: 112,
    borderRadius: 34,
    borderWidth: 1.5,
  },
  logoPlate: {
    width: 96,
    height: 96,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.25,
    shadowRadius: 28,
    elevation: 10,
  },
  textBlock: {
    alignItems: "center",
    marginTop: 22,
    gap: 6,
  },
  brand: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.7,
  },
  tagline: {
    fontSize: 15,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 280,
  },
  loaderTrack: {
    width: 180,
    height: 4,
    borderRadius: radius.full,
    overflow: "hidden",
    marginTop: 34,
  },
  loaderShimmer: {
    width: 100,
    height: 4,
  },
  attribution: {
    position: "absolute",
    bottom: 48,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
});

import { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import { Check, Lock, Mail, Sparkles, X } from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius } from "../theme/tokens";

export type OrbStatus = "idle" | "loading" | "success" | "error";

interface OpticalStatusOrbProps {
  status: OrbStatus;
  idleIcon?: "lock" | "mail" | "sparkles";
  size?: number;
}

export function OpticalStatusOrb({
  status,
  idleIcon = "lock",
  size = 92,
}: OpticalStatusOrbProps) {
  const { isDark } = useTheme();
  const ringRotate = useRef(new Animated.Value(0)).current;
  const orbScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const duration = status === "loading" ? 1050 : 12000;
    const loop = Animated.loop(
      Animated.timing(ringRotate, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    ringRotate.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [ringRotate, status]);

  useEffect(() => {
    if (status === "success" || status === "error") {
      orbScale.setValue(0.72);
      Animated.spring(orbScale, {
        toValue: 1,
        damping: 10,
        stiffness: 185,
        useNativeDriver: true,
      }).start();
    }
  }, [orbScale, status]);

  const spin = ringRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const activeColor =
    status === "success"
      ? "#10b981"
      : status === "error"
        ? "#ef4444"
        : "#38bdf8";

  const orbBg =
    status === "success"
      ? "#10b981"
      : status === "error"
        ? "#ef4444"
        : isDark
          ? "#18181b"
          : "#2563eb";

  const ringBase = isDark ? "rgba(255,255,255,0.10)" : "rgba(24,24,27,0.12)";
  const coreSize = Math.round(size * 0.56);

  return (
    <View style={[styles.stage, { width: size, height: size }]}>
      <Animated.View
        style={[
          styles.ringWrap,
          { width: size, height: size, transform: [{ rotate: spin }] },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 98 98">
          <Circle cx={49} cy={49} r={45} stroke={ringBase} strokeWidth={1.5} fill="none" />
          <Circle
            cx={49}
            cy={49}
            r={39}
            stroke={activeColor}
            strokeWidth={3}
            strokeDasharray="16 14 8 18"
            strokeLinecap="round"
            fill="none"
            opacity={0.95}
          />
          <G opacity={0.55}>
            <Circle
              cx={49}
              cy={49}
              r={32}
              stroke={activeColor}
              strokeWidth={1}
              strokeDasharray="3 5"
              fill="none"
            />
          </G>
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          styles.core,
          {
            width: coreSize,
            height: coreSize,
            backgroundColor: orbBg,
            shadowColor: activeColor,
            borderColor:
              status === "idle" || status === "loading"
                ? "rgba(255,255,255,0.22)"
                : "rgba(255,255,255,0.48)",
            transform: [{ scale: orbScale }],
          },
        ]}
      >
        {status === "loading" ? (
          <ActivityIndicator color="#ffffff" size="small" />
        ) : status === "success" ? (
          <Check size={23} color="#ffffff" strokeWidth={3} />
        ) : status === "error" ? (
          <X size={23} color="#ffffff" strokeWidth={3} />
        ) : idleIcon === "mail" ? (
          <Mail size={20} color="#ffffff" strokeWidth={2.2} />
        ) : idleIcon === "sparkles" ? (
          <Sparkles size={20} color="#ffffff" strokeWidth={2.2} />
        ) : (
          <Lock size={20} color="#ffffff" strokeWidth={2.2} />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  ringWrap: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  core: {
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 15,
    elevation: 7,
  },
});

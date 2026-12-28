import { useRef, type ReactNode } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../theme/ThemeContext";
import { radius } from "../theme/tokens";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  style,
}: ButtonProps) {
  const { colors, isDark } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const isDisabled = disabled || loading;

  const height = size === "sm" ? 36 : size === "lg" ? 48 : 42;
  const paddingHorizontal = size === "sm" ? 12 : size === "lg" ? 20 : 16;
  const fontSize = size === "sm" ? 13 : size === "lg" ? 15 : 14;

  const animateScale = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      damping: 15,
      stiffness: 300,
      mass: 0.65,
      useNativeDriver: true,
    }).start();
  };

  const textColor =
    variant === "primary" || variant === "danger"
      ? "#ffffff"
      : colors.textPrimary;

  const secondaryBg = isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.68)";
  const outlineBorder = isDark ? "rgba(255,255,255,0.18)" : "rgba(24,24,27,0.14)";

  const innerContent = loading ? (
    <ActivityIndicator size="small" color={textColor} />
  ) : (
    <View style={styles.content}>
      {icon}
      <Text style={[styles.label, { color: textColor, fontSize }]} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );

  return (
    <Animated.View
      style={[
        { transform: [{ scale }], alignSelf: fullWidth ? "stretch" : "flex-start" },
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        onPressIn={() => animateScale(0.96)}
        onPressOut={() => animateScale(1)}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={{ opacity: isDisabled ? 0.55 : 1 }}
      >
        {variant === "primary" ? (
          <LinearGradient
            colors={["#3b82f6", "#1d4ed8"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.base,
              styles.primaryShadow,
              { height, paddingHorizontal },
            ]}
          >
            {innerContent}
          </LinearGradient>
        ) : variant === "danger" ? (
          <LinearGradient
            colors={["#ef4444", "#b91c1c"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.base, { height, paddingHorizontal }]}
          >
            {innerContent}
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.base,
              {
                height,
                paddingHorizontal,
                backgroundColor: variant === "secondary" ? secondaryBg : "transparent",
                borderColor: outlineBorder,
                borderWidth: variant === "outline" || variant === "secondary" ? 1 : 0,
              },
            ]}
          >
            {innerContent}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryShadow: {
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 4,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  label: {
    fontWeight: "600",
    letterSpacing: -0.1,
  },
});

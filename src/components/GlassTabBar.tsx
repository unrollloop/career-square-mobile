import { useEffect, useRef } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { BlurView } from "expo-blur";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bookmark, Briefcase, CreditCard, FileText, User } from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius } from "../theme/tokens";

const ICONS: Record<string, typeof Briefcase> = {
  Jobs: Briefcase,
  Saved: Bookmark,
  Applied: FileText,
  Pricing: CreditCard,
  Account: User,
};

function TabItem({
  label,
  isFocused,
  onPress,
}: {
  label: string;
  isFocused: boolean;
  onPress: () => void;
}) {
  const { colors, isDark } = useTheme();
  const scale = useRef(new Animated.Value(isFocused ? 1 : 0.94)).current;
  const pillOpacity = useRef(new Animated.Value(isFocused ? 1 : 0)).current;
  const Icon = ICONS[label] ?? Briefcase;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: isFocused ? 1 : 0.94,
        damping: 16,
        stiffness: 240,
        useNativeDriver: true,
      }),
      Animated.timing(pillOpacity, {
        toValue: isFocused ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isFocused, pillOpacity, scale]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={styles.tab}
    >
      <Animated.View
        style={[
          styles.activePill,
          {
            opacity: pillOpacity,
            backgroundColor: isDark
              ? "rgba(59,130,246,0.22)"
              : "rgba(37,99,235,0.12)",
          },
        ]}
      />
      <Animated.View style={[styles.tabInner, { transform: [{ scale }] }]}>
        <Icon
          size={19}
          color={isFocused ? colors.accent : colors.textSecondary}
          strokeWidth={isFocused ? 2.3 : 1.9}
        />
        <Text
          style={[
            styles.label,
            {
              color: isFocused ? colors.accent : colors.textSecondary,
              fontWeight: isFocused ? "700" : "500",
            },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

/**
 * Floating frosted-glass bottom tab bar with animated active pill.
 */
export function GlassTabBar({ state, navigation }: BottomTabBarProps) {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 10);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: bottomOffset }]}
    >
      <View
        style={[
          styles.container,
          {
            borderColor: isDark
              ? "rgba(255,255,255,0.12)"
              : "rgba(255,255,255,0.8)",
            shadowOpacity: isDark ? 0.45 : 0.14,
          },
        ]}
      >
        <BlurView
          intensity={Platform.OS === "android" ? 30 : 55}
          tint={isDark ? "dark" : "light"}
          style={[
            styles.blur,
            {
              backgroundColor: isDark
                ? "rgba(18,18,22,0.72)"
                : "rgba(255,255,255,0.74)",
            },
          ]}
        >
          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const onPress = () => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };
            return (
              <TabItem
                key={route.key}
                label={route.name}
                isFocused={isFocused}
                onPress={onPress}
              />
            );
          })}
        </BlurView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 14,
    right: 14,
  },
  container: {
    borderRadius: radius.full,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 10,
  },
  blur: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  tab: {
    flex: 1,
    height: 50,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  activePill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.full,
  },
  tabInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  label: {
    fontSize: 10,
    letterSpacing: -0.1,
  },
});

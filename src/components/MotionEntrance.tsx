import { useEffect, useRef, type ReactNode } from "react";
import { Animated, type StyleProp, type ViewStyle } from "react-native";

interface MotionEntranceProps {
  children: ReactNode;
  index?: number;
  delay?: number;
  offsetY?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Staggered spring entrance animation (fade + slide + gentle scale).
 * Runs fully on the native driver for 60fps performance.
 */
export function MotionEntrance({
  children,
  index = 0,
  delay,
  offsetY = 18,
  style,
}: MotionEntranceProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offsetY)).current;
  const scale = useRef(new Animated.Value(0.97)).current;

  useEffect(() => {
    const startDelay = delay ?? Math.min(index, 8) * 55;
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 340,
        delay: startDelay,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 18,
        stiffness: 170,
        mass: 0.9,
        delay: startDelay,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        damping: 16,
        stiffness: 180,
        mass: 0.85,
        delay: startDelay,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, index, opacity, scale, translateY]);

  return (
    <Animated.View
      style={[
        {
          opacity,
          transform: [{ translateY }, { scale }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

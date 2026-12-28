import { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import { Check, Lock, ShieldCheck, X } from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius, typography } from "../theme/tokens";
import { Button } from "./Button";

export type OtpVerifyState = "idle" | "verifying" | "success" | "error";

interface OpticalOtpVerifierProps {
  email: string;
  code: string;
  onChangeCode: (next: string) => void;
  state: OtpVerifyState;
  errorMessage?: string | null;
  onSubmit: () => void;
  onResend?: () => void;
  onContinue?: () => void;
  onResetError?: () => void;
  title?: string;
  submitLabel?: string;
}

const DIGIT_COUNT = 6;
const BOX_CENTERS_X = [25, 79, 133, 187, 241, 295];
const TRACE_ORIGIN_X = 160;

function maskEmail(email: string): string {
  const parts = email.trim().split("@");
  if (parts.length !== 2) return email;
  const local = parts[0];
  if (local.length <= 2) return `${local[0] ?? "*"}•••@${parts[1]}`;
  return `${local[0]}•••${local[local.length - 1]}@${parts[1]}`;
}

export function OpticalOtpVerifier({
  email,
  code,
  onChangeCode,
  state,
  errorMessage,
  onSubmit,
  onResend,
  onContinue,
  onResetError,
  title = "Security check",
  submitLabel = "Verify identity",
}: OpticalOtpVerifierProps) {
  const { colors, isDark } = useTheme();
  const inputRef = useRef<TextInput>(null);

  const ringRotate = useRef(new Animated.Value(0)).current;
  const orbScale = useRef(new Animated.Value(1)).current;
  const shakeX = useRef(new Animated.Value(0)).current;
  const cursorOpacity = useRef(new Animated.Value(1)).current;
  const verifiedFade = useRef(new Animated.Value(0)).current;

  // Continuous slow rotation of the HUD ring (faster while verifying)
  useEffect(() => {
    const duration = state === "verifying" ? 1100 : 12000;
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
  }, [ringRotate, state]);

  // Blinking cursor inside the active digit box
  useEffect(() => {
    if (state !== "idle") return;
    const blink = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, { toValue: 0.15, duration: 500, useNativeDriver: true }),
        Animated.timing(cursorOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    blink.start();
    return () => blink.stop();
  }, [cursorOpacity, state]);

  // State transitions: success pop & error shake
  useEffect(() => {
    if (state === "success") {
      orbScale.setValue(0.7);
      verifiedFade.setValue(0);
      Animated.parallel([
        Animated.spring(orbScale, {
          toValue: 1,
          damping: 10,
          stiffness: 180,
          useNativeDriver: true,
        }),
        Animated.timing(verifiedFade, {
          toValue: 1,
          duration: 320,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (state === "error") {
      orbScale.setValue(0.85);
      Animated.spring(orbScale, {
        toValue: 1,
        damping: 12,
        stiffness: 200,
        useNativeDriver: true,
      }).start();
      Animated.sequence([
        Animated.timing(shakeX, { toValue: -10, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 10, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: -7, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 7, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: -3, duration: 40, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 0, duration: 40, useNativeDriver: true }),
      ]).start();
    }
  }, [orbScale, shakeX, state, verifiedFade]);

  const spin = ringRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const activeColor =
    state === "success"
      ? "#10b981"
      : state === "error"
        ? "#ef4444"
        : "#38bdf8";

  const orbBg =
    state === "success"
      ? "#10b981"
      : state === "error"
        ? "#ef4444"
        : isDark
          ? "#18181b"
          : "#2563eb";

  const ringBase = isDark ? "rgba(255,255,255,0.10)" : "rgba(24,24,27,0.12)";
  const boxBg = isDark ? "rgba(9, 13, 22, 0.85)" : "rgba(255,255,255,0.9)";
  const subtitleText =
    state === "success"
      ? "Your code has been verified."
      : state === "error"
        ? `Check the code sent to ${maskEmail(email)}`
        : `Enter the 6-digit code sent to ${maskEmail(email)}`;

  const headingText =
    state === "success"
      ? "Verification complete"
      : state === "error"
        ? "Incorrect code"
        : title;

  return (
    <View style={styles.root}>
      <Text style={[typography.h2, styles.heading, { color: colors.textPrimary }]}>
        {headingText}
      </Text>
      <Text style={[typography.body, styles.subtitle, { color: colors.textSecondary }]}>
        {subtitleText}
      </Text>

      {/* Central Lock Orb + Rotating HUD Ring */}
      <View style={styles.orbStage}>
        <Animated.View style={[styles.ringWrap, { transform: [{ rotate: spin }] }]}>
          <Svg width={98} height={98} viewBox="0 0 98 98">
            <Circle
              cx={49}
              cy={49}
              r={45}
              stroke={ringBase}
              strokeWidth={1.5}
              fill="none"
            />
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
              <Circle cx={49} cy={49} r={32} stroke={activeColor} strokeWidth={1} strokeDasharray="3 5" fill="none" />
            </G>
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.orbCore,
            {
              backgroundColor: orbBg,
              shadowColor: activeColor,
              borderColor:
                state === "idle" || state === "verifying"
                  ? "rgba(255,255,255,0.2)"
                  : "rgba(255,255,255,0.45)",
              transform: [{ scale: orbScale }],
            },
          ]}
        >
          {state === "verifying" ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : state === "success" ? (
            <Check size={24} color="#ffffff" strokeWidth={3} />
          ) : state === "error" ? (
            <X size={24} color="#ffffff" strokeWidth={3} />
          ) : (
            <Lock size={21} color="#ffffff" strokeWidth={2.2} />
          )}
        </Animated.View>
      </View>

      {/* Glowing Curved Circuit Traces connecting Orb to 6 Digit Slots */}
      <View style={styles.tracesWrap} pointerEvents="none">
        <Svg width="100%" height={44} viewBox="0 0 320 44" preserveAspectRatio="none">
          {BOX_CENTERS_X.map((endX, idx) => {
            const lit =
              state === "error"
                ? true
                : state === "success"
                  ? false
                  : idx < code.length || idx === code.length;
            const d = `M ${TRACE_ORIGIN_X} 0 C ${TRACE_ORIGIN_X} 24, ${endX} 18, ${endX} 44`;
            return (
              <G key={idx}>
                <Path
                  d={d}
                  stroke={
                    state === "error"
                      ? "rgba(239,68,68,0.42)"
                      : lit
                        ? activeColor
                        : ringBase
                  }
                  strokeWidth={lit && state !== "error" ? 1.8 : 1.2}
                  fill="none"
                  opacity={lit ? 0.9 : 0.45}
                />
                <Circle
                  cx={endX}
                  cy={42}
                  r={2.2}
                  fill={
                    state === "error"
                      ? "#ef4444"
                      : lit
                        ? activeColor
                        : ringBase
                  }
                />
              </G>
            );
          })}
        </Svg>
      </View>

      {/* Main Content: 6 OTP Digit Boxes OR Success Confirmation */}
      {state === "success" ? (
        <Animated.View style={[styles.successWrap, { opacity: verifiedFade }]}>
          <View
            style={[
              styles.verifiedBanner,
              {
                backgroundColor: isDark
                  ? "rgba(16, 185, 129, 0.14)"
                  : "rgba(16, 185, 129, 0.12)",
                borderColor: "rgba(16, 185, 129, 0.48)",
              },
            ]}
          >
            <ShieldCheck size={18} color="#10b981" />
            <Text style={styles.verifiedLabel}>Code verified</Text>
          </View>
          <Text style={styles.verifiedHint}>Verification successful</Text>
          <Button
            title="Continue →"
            size="lg"
            fullWidth
            onPress={() => onContinue?.()}
            style={styles.continueBtn}
          />
        </Animated.View>
      ) : (
        <>
          <Pressable
            onPress={() => inputRef.current?.focus()}
            style={styles.inputOverlayWrap}
          >
            <Animated.View
              style={[
                styles.boxesRow,
                { transform: [{ translateX: shakeX }] },
              ]}
            >
              {Array.from({ length: DIGIT_COUNT }).map((_, idx) => {
                const digit = code[idx] ?? "";
                const isFocused = state === "idle" && idx === Math.min(code.length, DIGIT_COUNT - 1) && !digit;
                const isFilled = Boolean(digit);
                const borderColor =
                  state === "error"
                    ? "#ef4444"
                    : isFocused
                      ? activeColor
                      : isFilled
                        ? isDark
                          ? "rgba(56,189,248,0.45)"
                          : colors.accent
                        : isDark
                          ? "rgba(255,255,255,0.12)"
                          : "rgba(24,24,27,0.14)";

                return (
                  <View
                    key={idx}
                    style={[
                      styles.digitBox,
                      {
                        backgroundColor:
                          state === "error"
                            ? "rgba(239,68,68,0.10)"
                            : boxBg,
                        borderColor,
                        shadowColor:
                          state === "error"
                            ? "#ef4444"
                            : isFocused
                              ? activeColor
                              : "transparent",
                        shadowOpacity: state === "error" || isFocused ? 0.45 : 0,
                      },
                    ]}
                  >
                    {digit ? (
                      <Text
                        style={[
                          styles.digitText,
                          {
                            color: state === "error" ? "#f87171" : colors.textPrimary,
                          },
                        ]}
                      >
                        {digit}
                      </Text>
                    ) : isFocused ? (
                      <Animated.View
                        style={[
                          styles.caret,
                          { backgroundColor: activeColor, opacity: cursorOpacity },
                        ]}
                      />
                    ) : null}
                  </View>
                );
              })}
            </Animated.View>

            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={(raw) => {
                const clean = raw.replace(/\D/g, "").slice(0, DIGIT_COUNT);
                if (state === "error") onResetError?.();
                onChangeCode(clean);
              }}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              maxLength={DIGIT_COUNT}
              caretHidden
              autoFocus
              style={styles.hiddenInput}
            />
          </Pressable>

          {state === "error" ? (
            <View style={styles.errorArea}>
              <Text style={styles.errorText}>
                {errorMessage || "Incorrect code. Please try again."}
              </Text>
              <Pressable
                onPress={() => {
                  onChangeCode("");
                  onResetError?.();
                  inputRef.current?.focus();
                }}
                style={styles.retryCircle}
                accessibilityLabel="Clear and retry code"
              >
                <X size={20} color="#ffffff" strokeWidth={2.5} />
              </Pressable>
            </View>
          ) : (
            <>
              {onResend ? (
                <Pressable onPress={onResend} style={styles.resendRow}>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    Didn&apos;t get a code?{" "}
                    <Text style={{ color: activeColor, fontWeight: "700" }}>
                      Resend code
                    </Text>
                  </Text>
                </Pressable>
              ) : null}

              <Button
                title={submitLabel}
                size="lg"
                fullWidth
                loading={state === "verifying"}
                disabled={code.length !== DIGIT_COUNT}
                onPress={onSubmit}
              />
            </>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
  heading: {
    textAlign: "center",
  },
  subtitle: {
    textAlign: "center",
    fontSize: 13,
    marginBottom: 4,
  },
  orbStage: {
    width: 102,
    height: 102,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  ringWrap: {
    position: "absolute",
    width: 98,
    height: 98,
    alignItems: "center",
    justifyContent: "center",
  },
  orbCore: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 16,
    elevation: 8,
  },
  tracesWrap: {
    width: "100%",
    height: 44,
    marginTop: -6,
  },
  inputOverlayWrap: {
    width: "100%",
    position: "relative",
    marginBottom: 6,
  },
  boxesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 7,
  },
  digitBox: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 10,
    elevation: 2,
  },
  digitText: {
    fontSize: 21,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  caret: {
    width: 2,
    height: 22,
    borderRadius: 2,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.01,
  },
  resendRow: {
    paddingVertical: 6,
    marginBottom: 4,
  },
  successWrap: {
    width: "100%",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  verifiedBanner: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    borderWidth: 1.2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  verifiedLabel: {
    color: "#34d399",
    fontSize: 15,
    fontWeight: "700",
  },
  verifiedHint: {
    color: "#10b981",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  continueBtn: {
    marginTop: 2,
  },
  errorArea: {
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  errorText: {
    color: "#f87171",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  retryCircle: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#ef4444",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 6,
  },
});

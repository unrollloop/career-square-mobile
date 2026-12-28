import { useCallback, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  ArrowLeft,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius, spacing, typography } from "../theme/tokens";
import { gateway } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import type { RootStackParamList } from "../navigation/types";
import { GlassBackground } from "../components/GlassBackground";
import { GlassCard } from "../components/GlassCard";
import { MotionEntrance } from "../components/MotionEntrance";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { TurnstileField } from "../components/TurnstileField";
import {
  OpticalOtpVerifier,
  type OtpVerifyState,
} from "../components/OpticalOtpVerifier";
import {
  OpticalStatusOrb,
  type OrbStatus,
} from "../components/OpticalStatusOrb";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type AuthTab = "PASSWORD" | "OTP" | "MAGIC";

export function LoginScreen() {
  const { colors, isDark } = useTheme();
  const { refresh } = useAuth();
  const navigation = useNavigation<Nav>();

  const [tab, setTab] = useState<AuthTab>("PASSWORD");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpState, setOtpState] = useState<OtpVerifyState>("idle");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [orbStatus, setOrbStatus] = useState<OrbStatus>("idle");
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [loading, setLoading] = useState(false);

  const cardShake = useRef(new Animated.Value(0)).current;

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(cardShake, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(cardShake, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(cardShake, { toValue: -7, duration: 50, useNativeDriver: true }),
      Animated.timing(cardShake, { toValue: 7, duration: 50, useNativeDriver: true }),
      Animated.timing(cardShake, { toValue: -3, duration: 40, useNativeDriver: true }),
      Animated.timing(cardShake, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  };

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const bumpTurnstile = () => setTurnstileKey((k) => k + 1);

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setForgotMode(false);
    setOtpSent(false);
    setMagicSent(false);
    setResetSent(false);
    setOtpCode("");
    setOtpState("idle");
    setOtpError(null);
    setOrbStatus("idle");
    setInlineError(null);
    bumpTurnstile();
  };

  const handlePasswordLogin = async () => {
    if (!email.trim() || !password) {
      setOrbStatus("error");
      setInlineError("Enter your email and password.");
      triggerShake();
      return;
    }
    if (!turnstileToken) {
      setOrbStatus("error");
      setInlineError("Complete the verification check first.");
      triggerShake();
      return;
    }
    setLoading(true);
    setOrbStatus("loading");
    setInlineError(null);
    try {
      await gateway("auth.password.login", {
        email: email.trim().toLowerCase(),
        password,
        turnstileToken,
      });
      await refresh();
      setOrbStatus("success");
    } catch (err) {
      bumpTurnstile();
      setOrbStatus("error");
      setInlineError(err instanceof Error ? err.message : "Invalid email or password.");
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const handleOtpRequest = async () => {
    if (!email.trim()) {
      setOrbStatus("error");
      setInlineError("Enter your email address.");
      triggerShake();
      return;
    }
    if (!turnstileToken) {
      setOrbStatus("error");
      setInlineError("Complete the verification check first.");
      triggerShake();
      return;
    }
    setLoading(true);
    setOrbStatus("loading");
    setInlineError(null);
    try {
      await gateway("auth.otp.request", {
        email: email.trim().toLowerCase(),
        turnstileToken,
      });
      setOtpState("idle");
      setOtpError(null);
      setOrbStatus("idle");
      setOtpSent(true);
    } catch (err) {
      bumpTurnstile();
      setOrbStatus("error");
      setInlineError(err instanceof Error ? err.message : "Could not send code.");
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const handleOtpVerify = async () => {
    if (otpCode.trim().length !== 6) {
      setOtpState("error");
      setOtpError("Enter all 6 digits to verify.");
      return;
    }
    setOtpState("verifying");
    setOtpError(null);
    setLoading(true);
    try {
      await gateway("auth.otp.verify", {
        email: email.trim().toLowerCase(),
        code: otpCode.trim(),
      });
      await refresh();
      setOtpState("success");
    } catch (err) {
      setOtpState("error");
      setOtpError(
        err instanceof Error ? err.message : "Incorrect code. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleMagicLink = async () => {
    if (!email.trim()) {
      setOrbStatus("error");
      setInlineError("Enter your email address.");
      triggerShake();
      return;
    }
    if (!turnstileToken) {
      setOrbStatus("error");
      setInlineError("Complete the verification check first.");
      triggerShake();
      return;
    }
    setLoading(true);
    setOrbStatus("loading");
    setInlineError(null);
    try {
      await gateway("auth.magic_link.request", {
        email: email.trim().toLowerCase(),
        turnstileToken,
      });
      setMagicSent(true);
      setOrbStatus("success");
    } catch (err) {
      bumpTurnstile();
      setOrbStatus("error");
      setInlineError(err instanceof Error ? err.message : "Could not send link.");
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async () => {
    if (!email.trim()) {
      setOrbStatus("error");
      setInlineError("Enter your email address.");
      triggerShake();
      return;
    }
    if (!turnstileToken) {
      setOrbStatus("error");
      setInlineError("Complete the verification check first.");
      triggerShake();
      return;
    }
    setLoading(true);
    setOrbStatus("loading");
    setInlineError(null);
    try {
      await gateway("auth.password.reset.request", {
        email: email.trim().toLowerCase(),
        turnstileToken,
      });
      setOtpState("idle");
      setOtpError(null);
      setOtpCode("");
      setOrbStatus("idle");
      setResetSent(true);
    } catch (err) {
      bumpTurnstile();
      setOrbStatus("error");
      setInlineError(err instanceof Error ? err.message : "Could not send reset code.");
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const handleResetConfirm = async () => {
    if (otpCode.trim().length !== 6) {
      setOtpState("error");
      setOtpError("Enter all 6 digits to verify.");
      return;
    }
    if (newPassword.length < 8) {
      setOtpState("error");
      setOtpError("New password must be at least 8 characters.");
      return;
    }
    setOtpState("verifying");
    setOtpError(null);
    setLoading(true);
    try {
      await gateway("auth.password.reset.confirm", {
        email: email.trim().toLowerCase(),
        code: otpCode.trim(),
        newPassword,
      });
      await refresh();
      setOtpState("success");
    } catch (err) {
      setOtpState("error");
      setOtpError(err instanceof Error ? err.message : "Invalid reset code.");
    } finally {
      setLoading(false);
    }
  };

  const currentOrbIcon =
    tab === "MAGIC" ? "sparkles" : tab === "OTP" ? "mail" : "lock";

  const showOtpHud = (tab === "OTP" && otpSent) || (forgotMode && resetSent);

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.topBar}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={[
                styles.backBtn,
                {
                  backgroundColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(255,255,255,0.78)",
                  borderColor: isDark
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(24,24,27,0.08)",
                },
              ]}
            >
              <ArrowLeft size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            {!forgotMode && !showOtpHud ? (
              <MotionEntrance delay={0}>
                <GlassCard padded={false} rounded="full" contentStyle={styles.tabs}>
                  {(
                    [
                      { id: "PASSWORD", label: "Password" },
                      { id: "OTP", label: "Email OTP" },
                      { id: "MAGIC", label: "Magic Link" },
                    ] as const
                  ).map((item) => {
                    const active = tab === item.id;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => switchTab(item.id)}
                        style={[
                          styles.tabBtn,
                          { backgroundColor: active ? colors.accent : "transparent" },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tabLabel,
                            { color: active ? "#ffffff" : colors.textSecondary },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </GlassCard>
              </MotionEntrance>
            ) : null}

            <MotionEntrance delay={60}>
              <Animated.View style={{ transform: [{ translateX: cardShake }] }}>
                <GlassCard
                  highlight={orbStatus === "success" || orbStatus === "error"}
                  contentStyle={{ gap: 14 }}
                >
                  {showOtpHud ? (
                    <>
                      <OpticalOtpVerifier
                        title={forgotMode ? "Reset password" : "Security check"}
                        submitLabel={forgotMode ? "Reset & Verify" : "Verify identity"}
                        email={email}
                        code={otpCode}
                        onChangeCode={setOtpCode}
                        state={otpState}
                        errorMessage={otpError}
                        onSubmit={() =>
                          void (forgotMode ? handleResetConfirm() : handleOtpVerify())
                        }
                        onContinue={() => navigation.goBack()}
                        onResetError={() => {
                          setOtpState("idle");
                          setOtpError(null);
                        }}
                        onResend={() => {
                          if (forgotMode) {
                            setResetSent(false);
                          } else {
                            setOtpSent(false);
                          }
                          setOtpCode("");
                          setOtpState("idle");
                          setOtpError(null);
                          setOrbStatus("idle");
                          bumpTurnstile();
                        }}
                      />
                      {forgotMode && otpState !== "success" ? (
                        <Input
                          label="New password"
                          value={newPassword}
                          onChangeText={setNewPassword}
                          placeholder="Minimum 8 characters"
                          secureTextEntry
                          leftIcon={<Lock size={16} color={colors.textTertiary} />}
                        />
                      ) : null}
                    </>
                  ) : (
                    <>
                      <View style={styles.hudHeader}>
                        <OpticalStatusOrb
                          status={orbStatus}
                          idleIcon={currentOrbIcon}
                        />
                        <Text style={[typography.h2, { color: colors.textPrimary }]}>
                          {orbStatus === "success"
                            ? tab === "MAGIC"
                              ? "Magic link sent"
                              : "Identity verified"
                            : forgotMode
                              ? "Reset password"
                              : tab === "OTP"
                                ? "Email verification"
                                : tab === "MAGIC"
                                  ? "Magic sign-in"
                                  : "Welcome back"}
                        </Text>
                        <Text
                          style={[
                            typography.body,
                            { color: colors.textSecondary, textAlign: "center" },
                          ]}
                        >
                          {orbStatus === "success"
                            ? tab === "MAGIC"
                              ? `Open the link sent to ${email.trim().toLowerCase()} to sign in.`
                              : "You're securely signed in to Career Square."
                            : forgotMode
                              ? "Enter your email to receive a 6-digit reset code"
                              : tab === "OTP"
                                ? "We'll send a 6-digit code to verify your identity"
                                : tab === "MAGIC"
                                  ? "Passwordless sign-in link delivered to your inbox"
                                  : "Sign in securely to your Career Square account"}
                        </Text>
                      </View>

                      {orbStatus === "success" ? (
                        <View style={styles.successWrap}>
                          <View
                            style={[
                              styles.verifiedBanner,
                              {
                                backgroundColor: "rgba(16, 185, 129, 0.14)",
                                borderColor: "rgba(16, 185, 129, 0.48)",
                              },
                            ]}
                          >
                            <ShieldCheck size={18} color="#10b981" />
                            <Text style={styles.verifiedLabel}>
                              {tab === "MAGIC" ? "Link dispatched" : "Verified unlock"}
                            </Text>
                          </View>
                          <Button
                            title={tab === "MAGIC" ? "Done" : "Continue →"}
                            size="lg"
                            fullWidth
                            onPress={() => navigation.goBack()}
                          />
                        </View>
                      ) : (
                        <>
                          <Input
                            label="Email"
                            value={email}
                            onChangeText={(v) => {
                              setEmail(v);
                              if (orbStatus === "error") {
                                setOrbStatus("idle");
                                setInlineError(null);
                              }
                            }}
                            placeholder="you@example.com"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            leftIcon={<Mail size={16} color={colors.textTertiary} />}
                          />

                          {forgotMode ? (
                            <>
                              <TurnstileField
                                onVerify={handleTurnstileVerify}
                                resetKey={turnstileKey}
                              />
                              <Button
                                title="Send Reset Code"
                                size="lg"
                                fullWidth
                                loading={loading}
                                onPress={() => void handleResetRequest()}
                              />
                              <Button
                                title="Back to sign in"
                                variant="ghost"
                                fullWidth
                                onPress={() => {
                                  setForgotMode(false);
                                  setResetSent(false);
                                  setOrbStatus("idle");
                                  setInlineError(null);
                                  bumpTurnstile();
                                }}
                              />
                            </>
                          ) : tab === "PASSWORD" ? (
                            <>
                              <Input
                                label="Password"
                                value={password}
                                onChangeText={(v) => {
                                  setPassword(v);
                                  if (orbStatus === "error") {
                                    setOrbStatus("idle");
                                    setInlineError(null);
                                  }
                                }}
                                placeholder="Enter your password"
                                secureTextEntry
                                leftIcon={<Lock size={16} color={colors.textTertiary} />}
                              />
                              <Pressable
                                onPress={() => {
                                  setForgotMode(true);
                                  setResetSent(false);
                                  setOtpCode("");
                                  setOrbStatus("idle");
                                  setInlineError(null);
                                  bumpTurnstile();
                                }}
                                style={{ alignSelf: "flex-end" }}
                              >
                                <Text style={[typography.caption, { color: colors.accent }]}>
                                  Forgot password?
                                </Text>
                              </Pressable>
                              <TurnstileField
                                onVerify={handleTurnstileVerify}
                                resetKey={turnstileKey}
                              />
                              <Button
                                title="Verify & Sign In"
                                size="lg"
                                fullWidth
                                loading={loading}
                                onPress={() => void handlePasswordLogin()}
                              />
                            </>
                          ) : tab === "OTP" ? (
                            <>
                              <TurnstileField
                                onVerify={handleTurnstileVerify}
                                resetKey={turnstileKey}
                              />
                              <Button
                                title="Send Login Code"
                                size="lg"
                                fullWidth
                                loading={loading}
                                onPress={() => void handleOtpRequest()}
                              />
                            </>
                          ) : (
                            <>
                              <TurnstileField
                                onVerify={handleTurnstileVerify}
                                resetKey={turnstileKey}
                              />
                              <Button
                                title="Send Magic Link"
                                size="lg"
                                fullWidth
                                loading={loading}
                                icon={<Sparkles size={16} color="#ffffff" />}
                                onPress={() => void handleMagicLink()}
                              />
                            </>
                          )}

                          {inlineError ? (
                            <Text style={styles.inlineError}>{inlineError}</Text>
                          ) : null}
                        </>
                      )}
                    </>
                  )}
                </GlassCard>
              </Animated.View>
            </MotionEntrance>

            <MotionEntrance delay={120}>
              <Pressable
                onPress={() => navigation.replace("Register")}
                style={styles.switchRow}
              >
                <Text style={[typography.body, { color: colors.textSecondary }]}>
                  New to Career Square?{" "}
                  <Text style={{ color: colors.accent, fontWeight: "700" }}>
                    Create an account
                  </Text>
                </Text>
              </Pressable>
            </MotionEntrance>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { paddingHorizontal: spacing[4], paddingVertical: spacing[2] },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[8],
    gap: 14,
  },
  hudHeader: {
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  tabs: { flexDirection: "row", padding: 4 },
  tabBtn: {
    flex: 1,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: { fontSize: 12, fontWeight: "600" },
  successWrap: {
    gap: 12,
    marginTop: 4,
  },
  verifiedBanner: {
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
  inlineError: {
    color: "#f87171",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  switchRow: { alignItems: "center", paddingVertical: 8 },
});

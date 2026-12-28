import { useCallback, useState } from "react";
import {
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
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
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
import { LogoMark } from "../components/LogoMark";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { TurnstileField } from "../components/TurnstileField";
import { useDialog } from "../components/GlassDialog";
import {
  OpticalOtpVerifier,
  type OtpVerifyState,
} from "../components/OpticalOtpVerifier";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type AuthTab = "PASSWORD" | "OTP" | "MAGIC";

export function LoginScreen() {
  const { colors, isDark } = useTheme();
  const { refresh } = useAuth();
  const { showAlert } = useDialog();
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
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [loading, setLoading] = useState(false);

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
    bumpTurnstile();
  };

  const handlePasswordLogin = async () => {
    if (!email.trim() || !password) {
      showAlert("Missing details", "Enter your email and password.", "warning");
      return;
    }
    if (!turnstileToken) {
      showAlert("Verification required", "Please complete the verification check first.", "warning");
      return;
    }
    setLoading(true);
    try {
      await gateway("auth.password.login", {
        email: email.trim().toLowerCase(),
        password,
        turnstileToken,
      });
      await refresh();
      navigation.goBack();
    } catch (err) {
      bumpTurnstile();
      showAlert("Sign in failed", err instanceof Error ? err.message : "Unable to sign in", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpRequest = async () => {
    if (!email.trim()) {
      showAlert("Missing email", "Enter your email address.", "warning");
      return;
    }
    if (!turnstileToken) {
      showAlert("Verification required", "Please complete the verification check first.", "warning");
      return;
    }
    setLoading(true);
    try {
      await gateway("auth.otp.request", {
        email: email.trim().toLowerCase(),
        turnstileToken,
      });
      setOtpSent(true);
      showAlert("Code sent", `We sent a 6-digit login code to ${email.trim().toLowerCase()}.`, "success");
    } catch (err) {
      bumpTurnstile();
      showAlert("Could not send code", err instanceof Error ? err.message : "Request failed", "error");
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
      showAlert("Missing email", "Enter your email address.", "warning");
      return;
    }
    if (!turnstileToken) {
      showAlert("Verification required", "Please complete the verification check first.", "warning");
      return;
    }
    setLoading(true);
    try {
      await gateway("auth.magic_link.request", {
        email: email.trim().toLowerCase(),
        turnstileToken,
      });
      setMagicSent(true);
    } catch (err) {
      bumpTurnstile();
      showAlert("Could not send link", err instanceof Error ? err.message : "Request failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async () => {
    if (!email.trim()) {
      showAlert("Missing email", "Enter your email address.", "warning");
      return;
    }
    if (!turnstileToken) {
      showAlert("Verification required", "Please complete the verification check first.", "warning");
      return;
    }
    setLoading(true);
    try {
      await gateway("auth.password.reset.request", {
        email: email.trim().toLowerCase(),
        turnstileToken,
      });
      setResetSent(true);
      showAlert("Reset code sent", "Check your email for the 6-digit password reset code.", "success");
    } catch (err) {
      bumpTurnstile();
      showAlert("Reset failed", err instanceof Error ? err.message : "Request failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleResetConfirm = async () => {
    if (otpCode.trim().length !== 6 || newPassword.length < 8) {
      showAlert("Invalid details", "Enter the 6-digit code and a new password (8+ chars).", "warning");
      return;
    }
    setLoading(true);
    try {
      await gateway("auth.password.reset.confirm", {
        email: email.trim().toLowerCase(),
        code: otpCode.trim(),
        newPassword,
      });
      await refresh();
      navigation.goBack();
    } catch (err) {
      showAlert("Could not reset password", err instanceof Error ? err.message : "Invalid code", "error");
    } finally {
      setLoading(false);
    }
  };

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
            <MotionEntrance delay={0}>
              <View style={styles.brand}>
                <LogoMark size={48} />
                <Text style={[typography.h1, { color: colors.textPrimary }]}>
                  {forgotMode ? "Reset password" : "Welcome back"}
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary, textAlign: "center" }]}>
                  {forgotMode
                    ? "We'll send a 6-digit code to reset your password"
                    : "Sign in with password, email OTP, or magic link"}
                </Text>
              </View>
            </MotionEntrance>

            {!forgotMode ? (
              <MotionEntrance delay={50}>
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

            <MotionEntrance delay={100}>
              <GlassCard contentStyle={{ gap: 14 }}>
                {tab === "OTP" && otpSent ? (
                  <OpticalOtpVerifier
                    email={email}
                    code={otpCode}
                    onChangeCode={setOtpCode}
                    state={otpState}
                    errorMessage={otpError}
                    onSubmit={() => void handleOtpVerify()}
                    onContinue={() => navigation.goBack()}
                    onResetError={() => {
                      setOtpState("idle");
                      setOtpError(null);
                    }}
                    onResend={() => {
                      setOtpSent(false);
                      setOtpCode("");
                      setOtpState("idle");
                      setOtpError(null);
                      bumpTurnstile();
                    }}
                  />
                ) : (
                  <>
                <Input
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon={<Mail size={16} color={colors.textTertiary} />}
                />

                {forgotMode ? (
                  resetSent ? (
                    <>
                      <Input
                        label="6-digit reset code"
                        value={otpCode}
                        onChangeText={setOtpCode}
                        placeholder="123456"
                        keyboardType="number-pad"
                        maxLength={6}
                        leftIcon={<KeyRound size={16} color={colors.textTertiary} />}
                      />
                      <Input
                        label="New password"
                        value={newPassword}
                        onChangeText={setNewPassword}
                        placeholder="Minimum 8 characters"
                        secureTextEntry
                        leftIcon={<Lock size={16} color={colors.textTertiary} />}
                      />
                      <Button
                        title="Reset & Sign In"
                        size="lg"
                        fullWidth
                        loading={loading}
                        onPress={() => void handleResetConfirm()}
                      />
                    </>
                  ) : (
                    <>
                      <TurnstileField onVerify={handleTurnstileVerify} resetKey={turnstileKey} />
                      <Button
                        title="Send Reset Code"
                        size="lg"
                        fullWidth
                        loading={loading}
                        onPress={() => void handleResetRequest()}
                      />
                    </>
                  )
                ) : tab === "PASSWORD" ? (
                  <>
                    <Input
                      label="Password"
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Enter your password"
                      secureTextEntry
                      leftIcon={<Lock size={16} color={colors.textTertiary} />}
                    />
                    <Pressable
                      onPress={() => {
                        setForgotMode(true);
                        setResetSent(false);
                        setOtpCode("");
                        bumpTurnstile();
                      }}
                      style={{ alignSelf: "flex-end" }}
                    >
                      <Text style={[typography.caption, { color: colors.accent }]}>
                        Forgot password?
                      </Text>
                    </Pressable>
                    <TurnstileField onVerify={handleTurnstileVerify} resetKey={turnstileKey} />
                    <Button
                      title="Sign in"
                      size="lg"
                      fullWidth
                      loading={loading}
                      onPress={() => void handlePasswordLogin()}
                    />
                  </>
                ) : tab === "OTP" ? (
                  <>
                    <TurnstileField onVerify={handleTurnstileVerify} resetKey={turnstileKey} />
                    <Button
                      title="Send Login Code"
                      size="lg"
                      fullWidth
                      loading={loading}
                      onPress={() => void handleOtpRequest()}
                    />
                  </>
                ) : magicSent ? (
                  <View style={[styles.successBox, { backgroundColor: colors.successSoft }]}>
                    <CheckCircle2 size={22} color={colors.success} />
                    <Text style={[typography.bodyMedium, { color: colors.success, flex: 1 }]}>
                      Magic sign-in link sent to {email.trim().toLowerCase()}. Open it on this device to finish signing in.
                    </Text>
                  </View>
                ) : (
                  <>
                    <TurnstileField onVerify={handleTurnstileVerify} resetKey={turnstileKey} />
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

                {forgotMode ? (
                  <Button
                    title="Back to sign in"
                    variant="ghost"
                    fullWidth
                    onPress={() => {
                      setForgotMode(false);
                      setResetSent(false);
                      bumpTurnstile();
                    }}
                  />
                ) : null}
                  </>
                )}
              </GlassCard>
            </MotionEntrance>

            <MotionEntrance delay={150}>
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
    paddingTop: spacing[4],
    paddingBottom: spacing[8],
    gap: 16,
  },
  brand: { alignItems: "center", gap: 8 },
  tabs: { flexDirection: "row", padding: 4 },
  tabBtn: {
    flex: 1,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: { fontSize: 12, fontWeight: "600" },
  successBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: radius.md,
  },
  switchRow: { alignItems: "center", paddingVertical: 8 },
});

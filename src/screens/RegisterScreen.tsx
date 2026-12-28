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
import { ArrowLeft, Briefcase, Lock, Mail, User } from "lucide-react-native";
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

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function RegisterScreen() {
  const { colors, isDark } = useTheme();
  const { refresh } = useAuth();
  const { showAlert } = useDialog();
  const navigation = useNavigation<Nav>();

  const [role, setRole] = useState<"CANDIDATE" | "VENDOR">("CANDIDATE");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      showAlert("Missing details", "Please complete all fields.", "warning");
      return;
    }
    if (!turnstileToken) {
      showAlert("Verification required", "Please complete the verification check first.", "warning");
      return;
    }
    setLoading(true);
    try {
      await gateway("auth.register", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        actorType: role,
        turnstileToken,
      });
      await refresh();
      navigation.goBack();
    } catch (err) {
      setTurnstileKey((k) => k + 1);
      showAlert(
        "Registration failed",
        err instanceof Error ? err.message : "Could not create account",
        "error",
      );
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
                <LogoMark size={46} />
                <Text style={[typography.h1, { color: colors.textPrimary }]}>
                  Create account
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary, textAlign: "center" }]}>
                  Join Career Square as a candidate or hiring partner
                </Text>
              </View>
            </MotionEntrance>

            <MotionEntrance delay={80}>
              <GlassCard contentStyle={{ gap: 14 }}>
                <View style={styles.roleRow}>
                  {(
                    [
                      { id: "CANDIDATE", label: "Candidate", icon: User },
                      { id: "VENDOR", label: "Recruiter", icon: Briefcase },
                    ] as const
                  ).map((item) => {
                    const active = role === item.id;
                    const Icon = item.icon;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => setRole(item.id)}
                        style={[
                          styles.roleBtn,
                          {
                            backgroundColor: active
                              ? colors.accent
                              : isDark
                                ? "rgba(255,255,255,0.07)"
                                : "rgba(24,24,27,0.05)",
                            borderColor: active
                              ? colors.accent
                              : isDark
                                ? "rgba(255,255,255,0.12)"
                                : "rgba(24,24,27,0.08)",
                          },
                        ]}
                      >
                        <Icon size={16} color={active ? "#ffffff" : colors.textSecondary} />
                        <Text
                          style={[
                            styles.roleLabel,
                            { color: active ? "#ffffff" : colors.textPrimary },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Input
                  label="Full name"
                  value={name}
                  onChangeText={setName}
                  placeholder="Your name"
                  leftIcon={<User size={16} color={colors.textTertiary} />}
                />
                <Input
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon={<Mail size={16} color={colors.textTertiary} />}
                />
                <Input
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Minimum 8 characters"
                  secureTextEntry
                  leftIcon={<Lock size={16} color={colors.textTertiary} />}
                />
                <TurnstileField onVerify={handleTurnstileVerify} resetKey={turnstileKey} />
                <Button
                  title="Create Account"
                  size="lg"
                  fullWidth
                  loading={loading}
                  onPress={() => void handleRegister()}
                />
              </GlassCard>
            </MotionEntrance>

            <MotionEntrance delay={140}>
              <Pressable
                onPress={() => navigation.replace("Login")}
                style={styles.switchRow}
              >
                <Text style={[typography.body, { color: colors.textSecondary }]}>
                  Already have an account?{" "}
                  <Text style={{ color: colors.accent, fontWeight: "700" }}>Sign in</Text>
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
    gap: 20,
  },
  brand: { alignItems: "center", gap: 8 },
  roleRow: { flexDirection: "row", gap: 10 },
  roleBtn: {
    flex: 1,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  roleLabel: { fontSize: 13, fontWeight: "600" },
  switchRow: { alignItems: "center", paddingVertical: 8 },
});

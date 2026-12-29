import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  ChevronRight,
  ExternalLink,
  LogOut,
  Monitor,
  Moon,
  Shield,
  Sun,
  User as UserIcon,
} from "lucide-react-native";
import { useTheme, type ThemeMode } from "../theme/ThemeContext";
import { radius, spacing, typography } from "../theme/tokens";
import { gateway, SITE_URL } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import { getInitials, humanizeEnum } from "../lib/format";
import type { AccountUsageResponse } from "../lib/types";
import type { RootStackParamList } from "../navigation/types";
import { GlassBackground } from "../components/GlassBackground";
import { GlassCard } from "../components/GlassCard";
import { MotionEntrance } from "../components/MotionEntrance";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { useDialog } from "../components/GlassDialog";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const THEMES: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: "system", label: "System", icon: Monitor },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

export function AccountScreen() {
  const { colors, mode, setMode, isDark } = useTheme();
  const { user, signOut, isSigningOut } = useAuth();
  const { showDialog } = useDialog();
  const navigation = useNavigation<Nav>();

  const usageQuery = useQuery({
    queryKey: ["account-usage", user?.id],
    queryFn: () => gateway<AccountUsageResponse>("account.usage"),
    enabled: Boolean(user?.actorId),
  });

  const confirmSignOut = () => {
    showDialog({
      title: "Sign out",
      message: "Are you sure you want to sign out of Career Square?",
      tone: "warning",
      cancelLabel: "Cancel",
      confirmLabel: "Sign out",
      danger: true,
      onConfirm: () => void signOut(),
    });
  };

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <MotionEntrance delay={0}>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>Account</Text>
          </MotionEntrance>

          <MotionEntrance delay={60}>
            {user ? (
              <GlassCard highlight contentStyle={styles.profileCard}>
                <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
                  <Text style={styles.avatarText}>{getInitials(user.name)}</Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>{user.name}</Text>
                  <Text style={[typography.body, { color: colors.textSecondary }]} numberOfLines={1}>
                    {user.email}
                  </Text>
                  <View style={{ flexDirection: "row", gap: 6, marginTop: 2 }}>
                    <Badge label={humanizeEnum(user.actorType)} tone="accent" />
                    {usageQuery.data?.plan ? (
                      <Badge label={usageQuery.data.plan.name} tone="success" />
                    ) : null}
                  </View>
                </View>
              </GlassCard>
            ) : (
              <GlassCard contentStyle={{ gap: 12 }}>
                <View style={styles.guestRow}>
                  <View style={[styles.guestIcon, { backgroundColor: colors.accentSoft }]}>
                    <UserIcon size={22} color={colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.title, { color: colors.textPrimary }]}>
                      Welcome to Career Square
                    </Text>
                    <Text style={[typography.body, { color: colors.textSecondary }]}>
                      Sign in to sync saved jobs, applications, and plans.
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Button
                    title="Sign in"
                    style={{ flex: 1 }}
                    fullWidth
                    onPress={() => navigation.navigate("Login")}
                  />
                  <Button
                    title="Create account"
                    variant="secondary"
                    style={{ flex: 1 }}
                    fullWidth
                    onPress={() => navigation.navigate("Register")}
                  />
                </View>
              </GlassCard>
            )}
          </MotionEntrance>

          {user && usageQuery.data?.usage?.length ? (
            <MotionEntrance delay={120}>
              <GlassCard contentStyle={{ gap: 12 }}>
                <Text style={[typography.title, { color: colors.textPrimary }]}>
                  Plan usage
                </Text>
                {usageQuery.data.usage.map((u) => {
                  const pct =
                    u.unlimited || !u.limit
                      ? 0
                      : Math.min(100, Math.round((u.used / u.limit) * 100));
                  return (
                    <View key={u.feature} style={{ gap: 5 }}>
                      <View style={styles.usageLabelRow}>
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>
                          {humanizeEnum(u.feature)}
                        </Text>
                        <Text style={[typography.caption, { color: colors.textPrimary }]}>
                          {u.unlimited ? `${u.used} · Unlimited` : `${u.used} / ${u.limit ?? 0}`}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.track,
                          {
                            backgroundColor: isDark
                              ? "rgba(255,255,255,0.08)"
                              : "rgba(24,24,27,0.08)",
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.fill,
                            {
                              width: u.unlimited ? "100%" : `${pct}%`,
                              backgroundColor: colors.accent,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </GlassCard>
            </MotionEntrance>
          ) : null}

          <MotionEntrance delay={160}>
            <GlassCard contentStyle={{ gap: 12 }}>
              <Text style={[typography.title, { color: colors.textPrimary }]}>Appearance</Text>
              <View style={styles.themeRow}>
                {THEMES.map((t) => {
                  const active = mode === t.id;
                  const Icon = t.icon;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => setMode(t.id)}
                      style={[
                        styles.themeBtn,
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
                          styles.themeLabel,
                          { color: active ? "#ffffff" : colors.textPrimary },
                        ]}
                      >
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </GlassCard>
          </MotionEntrance>

          <MotionEntrance delay={200}>
            <GlassCard padded={false}>
              {[
                {
                  label: "Open Web Dashboard",
                  icon: ExternalLink,
                  onPress: () => void Linking.openURL(`${SITE_URL}/account`),
                },
                {
                  label: "Privacy Policy",
                  icon: Shield,
                  onPress: () => void Linking.openURL(`${SITE_URL}/privacy`),
                },
                {
                  label: "Terms of Service",
                  icon: Shield,
                  onPress: () => void Linking.openURL(`${SITE_URL}/terms`),
                },
              ].map((item, idx, arr) => {
                const Icon = item.icon;
                return (
                  <Pressable
                    key={item.label}
                    onPress={item.onPress}
                    style={[
                      styles.linkRow,
                      idx < arr.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: isDark
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(24,24,27,0.07)",
                      },
                    ]}
                  >
                    <View style={styles.linkLeft}>
                      <Icon size={17} color={colors.textSecondary} />
                      <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                        {item.label}
                      </Text>
                    </View>
                    <ChevronRight size={17} color={colors.textTertiary} />
                  </Pressable>
                );
              })}
            </GlassCard>
          </MotionEntrance>

          {user ? (
            <MotionEntrance delay={240}>
              <Button
                title="Sign out"
                variant="danger"
                fullWidth
                loading={isSigningOut}
                icon={<LogOut size={16} color="#ffffff" />}
                onPress={confirmSignOut}
              />
            </MotionEntrance>
          ) : null}

          <Text style={[styles.footerNote, { color: colors.textTertiary }]}>
            Career Square Mobile v1.0.0 · Unroll Loop Technologies
          </Text>
        </ScrollView>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: 110,
    gap: 14,
  },
  profileCard: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#ffffff", fontSize: 18, fontWeight: "700" },
  guestRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  guestIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  usageLabelRow: { flexDirection: "row", justifyContent: "space-between" },
  track: { height: 6, borderRadius: radius.full, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.full },
  themeRow: { flexDirection: "row", gap: 8 },
  themeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  themeLabel: { fontSize: 13, fontWeight: "600" },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: 14,
  },
  linkLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  footerNote: { fontSize: 11, textAlign: "center", marginTop: 4 },
});

import { useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  Sparkles,
  Wallet,
} from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius, spacing, typography } from "../theme/tokens";
import { fetchPublicJob, gateway } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import {
  formatExperience,
  formatRelativeTime,
  formatSalary,
  getInitials,
  humanizeEnum,
  stripHtmlToText,
} from "../lib/format";
import type { SavedJobItem } from "../lib/types";
import type { RootStackParamList } from "../navigation/types";
import { GlassBackground } from "../components/GlassBackground";
import { GlassCard } from "../components/GlassCard";
import { MotionEntrance } from "../components/MotionEntrance";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { EmptyState } from "../components/EmptyState";
import { useDialog } from "../components/GlassDialog";

type Route = RouteProp<RootStackParamList, "JobDetail">;
type Nav = NativeStackNavigationProp<RootStackParamList>;

export function JobDetailScreen() {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { showAlert, showDialog } = useDialog();
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();

  const [applyOpen, setApplyOpen] = useState(false);
  const [coverNote, setCoverNote] = useState("");

  const jobQuery = useQuery({
    queryKey: ["public-job", route.params.slug],
    queryFn: () => fetchPublicJob(route.params.slug),
  });

  const savedQuery = useQuery({
    queryKey: ["saved-jobs", user?.id],
    queryFn: () => gateway<{ jobs: SavedJobItem[] }>("job.saved.list"),
    enabled: user?.actorType === "CANDIDATE",
  });

  const job = jobQuery.data;
  const isSaved = Boolean(job && (savedQuery.data?.jobs ?? []).some((s) => s.id === job.id));

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!job) return;
      if (isSaved) {
        await gateway("job.unsave", { jobId: job.id });
      } else {
        await gateway("job.save", { jobId: job.id });
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["saved-jobs"] });
    },
    onError: (err: Error) => showAlert("Error", err.message, "error"),
  });

  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!job) return;
      await gateway("application.submit", {
        jobId: job.id,
        coverNote: coverNote.trim() || undefined,
      });
    },
    onSuccess: () => {
      setApplyOpen(false);
      setCoverNote("");
      void queryClient.invalidateQueries({ queryKey: ["applications"] });
      showAlert("Application sent", "Track your status anytime in the Applied tab.", "success");
    },
    onError: (err: Error) => showAlert("Could not apply", err.message, "error"),
  });

  const handlePrimaryAction = async () => {
    if (!job) return;
    if (job.applyType === "PLUS_REQUIRED") {
      navigation.navigate("MainTabs", { screen: "Pricing" } as never);
      return;
    }
    if (job.applyType === "external" && job.externalApplyUrl) {
      await Linking.openURL(job.externalApplyUrl);
      if (user?.actorType === "CANDIDATE") {
        showDialog({
          title: "Track this application?",
          message: "Once you finish applying on the company portal, add it to your Applied tracker.",
          tone: "info",
          cancelLabel: "Not now",
          confirmLabel: "Yes, track it",
          onConfirm: () => {
            void gateway("application.confirmExternal", { jobId: job.id })
              .then(() => queryClient.invalidateQueries({ queryKey: ["applications"] }))
              .catch((e: Error) => showAlert("Error", e.message, "error"));
          },
        });
      }
      return;
    }
    if (!user) {
      navigation.navigate("Login");
      return;
    }
    if (user.actorType !== "CANDIDATE") {
      showAlert("Candidate account required", "Please sign in with a candidate account to apply.", "warning");
      return;
    }
    setApplyOpen(true);
  };

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={[
              styles.iconBtn,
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

          <Text style={[typography.title, { color: colors.textPrimary }]} numberOfLines={1}>
            Job Details
          </Text>

          <Pressable
            onPress={() => {
              if (!user) {
                navigation.navigate("Login");
                return;
              }
              saveMutation.mutate();
            }}
            style={[
              styles.iconBtn,
              {
                backgroundColor: isSaved
                  ? colors.accentSoft
                  : isDark
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(255,255,255,0.78)",
                borderColor: isDark
                  ? "rgba(255,255,255,0.12)"
                  : "rgba(24,24,27,0.08)",
              },
            ]}
          >
            <Bookmark
              size={19}
              color={isSaved ? colors.accent : colors.textPrimary}
              fill={isSaved ? colors.accent : "none"}
            />
          </Pressable>
        </View>

        {jobQuery.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : jobQuery.isError || !job ? (
          <EmptyState
            icon={<Briefcase size={24} color={colors.textTertiary} />}
            title="Job not found"
            description="This position may have closed or expired."
            actionTitle="Back to jobs"
            onAction={() => navigation.goBack()}
          />
        ) : (
          <>
            <ScrollView
              contentContainerStyle={styles.scroll}
              showsVerticalScrollIndicator={false}
            >
              <MotionEntrance delay={0}>
                <GlassCard highlight={job.isPremium} contentStyle={styles.heroCard}>
                  <View style={styles.companyHeader}>
                    <View
                      style={[
                        styles.monogram,
                        { backgroundColor: colors.accentSoft },
                      ]}
                    >
                      <Text style={[styles.monogramText, { color: colors.accentText }]}>
                        {getInitials(job.companyName)}
                      </Text>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.companyRow}>
                        <Text style={[typography.bodyMedium, { color: colors.textSecondary }]}>
                          {job.companyName}
                        </Text>
                        {job.companyVerified ? (
                          <BadgeCheck size={15} color={colors.accent} />
                        ) : null}
                      </View>
                      <View style={styles.timeRow}>
                        <Clock size={12} color={colors.textTertiary} />
                        <Text style={[styles.metaSmall, { color: colors.textTertiary }]}>
                          Posted {formatRelativeTime(job.publishedAt)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <Text style={[typography.h2, { color: colors.textPrimary }]}>
                    {job.title}
                  </Text>

                  <View style={styles.badgeRow}>
                    {job.isPremium ? (
                      <Badge
                        label="Plus"
                        tone="accent"
                        icon={<Sparkles size={11} color={colors.accentText} />}
                      />
                    ) : null}
                    {job.workplaceType ? (
                      <Badge label={humanizeEnum(job.workplaceType)} tone="neutral" />
                    ) : null}
                    {job.employmentType ? (
                      <Badge label={humanizeEnum(job.employmentType)} tone="neutral" />
                    ) : null}
                  </View>

                  <View style={styles.metricRow}>
                    <View
                      style={[
                        styles.metricTile,
                        {
                          backgroundColor: isDark
                            ? "rgba(255,255,255,0.06)"
                            : "rgba(24,24,27,0.04)",
                          borderColor: isDark
                            ? "rgba(255,255,255,0.08)"
                            : "rgba(24,24,27,0.06)",
                        },
                      ]}
                    >
                      <Wallet size={15} color={colors.success} />
                      <Text style={[styles.metricLabel, { color: colors.textTertiary }]}>
                        Compensation
                      </Text>
                      <Text
                        style={[styles.metricValue, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency) ?? "Disclosed later"}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.metricTile,
                        {
                          backgroundColor: isDark
                            ? "rgba(255,255,255,0.06)"
                            : "rgba(24,24,27,0.04)",
                          borderColor: isDark
                            ? "rgba(255,255,255,0.08)"
                            : "rgba(24,24,27,0.06)",
                        },
                      ]}
                    >
                      <Briefcase size={15} color={colors.info} />
                      <Text style={[styles.metricLabel, { color: colors.textTertiary }]}>
                        Experience
                      </Text>
                      <Text
                        style={[styles.metricValue, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {formatExperience(job.experienceMin, job.experienceMax) ?? "Open"}
                      </Text>
                    </View>
                  </View>
                  {job.location ? (
                    <View style={styles.statItem}>
                      <MapPin size={14} color={colors.accent} />
                      <Text style={[styles.statText, { color: colors.textSecondary }]}>
                        {job.location}
                      </Text>
                    </View>
                  ) : null}
                </GlassCard>
              </MotionEntrance>

              {job.skills.length > 0 ? (
                <MotionEntrance delay={80}>
                  <GlassCard contentStyle={{ gap: 10 }}>
                    <Text style={[typography.title, { color: colors.textPrimary }]}>
                      Skills
                    </Text>
                    <View style={styles.skillsWrap}>
                      {job.skills.map((skill) => (
                        <Badge key={skill} label={skill} tone="neutral" />
                      ))}
                    </View>
                  </GlassCard>
                </MotionEntrance>
              ) : null}

              <MotionEntrance delay={140}>
                <GlassCard contentStyle={{ gap: 10 }}>
                  <Text style={[typography.title, { color: colors.textPrimary }]}>
                    About the role
                  </Text>
                  <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 22 }]}>
                    {stripHtmlToText(job.description)}
                  </Text>

                  {!job.isPlusUnlocked ? (
                    <View
                      style={[
                        styles.lockBanner,
                        { backgroundColor: colors.accentSoft, borderColor: colors.accent },
                      ]}
                    >
                      <Lock size={16} color={colors.accent} />
                      <Text style={[typography.bodyMedium, { color: colors.accentText, flex: 1 }]}>
                        Full description and direct apply link require Verified Plus.
                      </Text>
                    </View>
                  ) : null}
                </GlassCard>
              </MotionEntrance>

              {job.responsibilities ? (
                <MotionEntrance delay={190}>
                  <GlassCard contentStyle={{ gap: 8 }}>
                    <Text style={[typography.title, { color: colors.textPrimary }]}>
                      Responsibilities
                    </Text>
                    <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 22 }]}>
                      {stripHtmlToText(job.responsibilities)}
                    </Text>
                  </GlassCard>
                </MotionEntrance>
              ) : null}

              {job.requirements ? (
                <MotionEntrance delay={230}>
                  <GlassCard contentStyle={{ gap: 8 }}>
                    <Text style={[typography.title, { color: colors.textPrimary }]}>
                      Requirements
                    </Text>
                    <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 22 }]}>
                      {stripHtmlToText(job.requirements)}
                    </Text>
                  </GlassCard>
                </MotionEntrance>
              ) : null}

              <MotionEntrance delay={270}>
                <GlassCard contentStyle={{ gap: 8 }}>
                  <View style={styles.companyRow}>
                    <Building2 size={16} color={colors.accent} />
                    <Text style={[typography.title, { color: colors.textPrimary }]}>
                      {job.company.name}
                    </Text>
                  </View>
                  {job.company.industry || job.company.size ? (
                    <Text style={[typography.caption, { color: colors.textTertiary }]}>
                      {[job.company.industry, job.company.size].filter(Boolean).join(" · ")}
                    </Text>
                  ) : null}
                  {job.company.description ? (
                    <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 21 }]}>
                      {stripHtmlToText(job.company.description)}
                    </Text>
                  ) : null}
                </GlassCard>
              </MotionEntrance>
            </ScrollView>

            <SafeAreaView edges={["bottom"]} style={styles.bottomWrap}>
              <GlassCard rounded="xl" contentStyle={styles.bottomBar}>
                <Button
                  title={
                    job.applyType === "PLUS_REQUIRED"
                      ? "Unlock with Plus"
                      : job.applyType === "external"
                        ? job.applyButtonLabel || "Apply on Careers Site"
                        : "Quick Apply"
                  }
                  size="lg"
                  fullWidth
                  icon={
                    job.applyType === "PLUS_REQUIRED" ? (
                      <Sparkles size={17} color="#ffffff" />
                    ) : job.applyType === "external" ? (
                      <ExternalLink size={17} color="#ffffff" />
                    ) : undefined
                  }
                  onPress={() => void handlePrimaryAction()}
                />
              </GlassCard>
            </SafeAreaView>
          </>
        )}

        <Modal
          visible={applyOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setApplyOpen(false)}
        >
          <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
            <GlassCard rounded="xl" contentStyle={styles.modalCard}>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                Apply to {job?.companyName}
              </Text>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                Your default resume from Career Square will be attached automatically.
              </Text>
              <Input
                label="Cover note (optional)"
                value={coverNote}
                onChangeText={setCoverNote}
                placeholder="Share a quick highlight about why you're a great fit..."
                multiline
              />
              <View style={styles.modalActions}>
                <Button
                  title="Cancel"
                  variant="secondary"
                  style={{ flex: 1 }}
                  fullWidth
                  onPress={() => setApplyOpen(false)}
                />
                <Button
                  title="Submit"
                  loading={applyMutation.isPending}
                  style={{ flex: 1 }}
                  fullWidth
                  onPress={() => applyMutation.mutate()}
                />
              </View>
            </GlassCard>
          </View>
        </Modal>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: 120,
    gap: 14,
  },
  heroCard: { gap: 12 },
  companyHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  monogram: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  monogramText: { fontSize: 15, fontWeight: "700" },
  companyRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaSmall: { fontSize: 12 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  metricRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  metricTile: {
    flex: 1,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  metricLabel: { fontSize: 11, fontWeight: "500" },
  metricValue: { fontSize: 13, fontWeight: "700" },
  statsGrid: { gap: 8, marginTop: 4 },
  statItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  statText: { fontSize: 14, fontWeight: "600" },
  skillsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  lockBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  bottomWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 8,
  },
  bottomBar: {
    padding: 12,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  modalCard: { gap: 14 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 4 },
});

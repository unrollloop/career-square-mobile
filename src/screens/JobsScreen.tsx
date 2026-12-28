import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Search, SlidersHorizontal, Sparkles, X } from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius, spacing, typography } from "../theme/tokens";
import { fetchPublicJobs, gateway } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import type { JobSummary, SavedJobItem } from "../lib/types";
import type { RootStackParamList } from "../navigation/types";
import { GlassBackground } from "../components/GlassBackground";
import { GlassCard } from "../components/GlassCard";
import { MotionEntrance } from "../components/MotionEntrance";
import { LogoMark } from "../components/LogoMark";
import { Input } from "../components/Input";
import { JobCard } from "../components/JobCard";
import { SkeletonCard } from "../components/SkeletonCard";
import { EmptyState } from "../components/EmptyState";
import { Button } from "../components/Button";
import { useDialog } from "../components/GlassDialog";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const FILTERS = [
  { id: "ALL", label: "All Jobs" },
  { id: "REMOTE", label: "Remote" },
  { id: "HYBRID", label: "Hybrid" },
  { id: "ON_SITE", label: "On-site" },
  { id: "PLUS", label: "Featured" },
] as const;

const EMPLOYMENT_TYPES = [
  { id: "", label: "Any" },
  { id: "FULL_TIME", label: "Full-time" },
  { id: "PART_TIME", label: "Part-time" },
  { id: "CONTRACT", label: "Contract" },
  { id: "INTERNSHIP", label: "Internship" },
  { id: "FREELANCE", label: "Freelance" },
] as const;

const EXPERIENCE_LEVELS = [
  { id: "", label: "Any" },
  { id: "entry", label: "Entry (0–2y)" },
  { id: "mid", label: "Mid (3–5y)" },
  { id: "senior", label: "Senior (6+y)" },
] as const;

const SORT_OPTIONS = [
  { id: "newest", label: "Newest" },
  { id: "salary_high", label: "Highest salary" },
  { id: "experience_low", label: "Least experience" },
  { id: "company_asc", label: "Company A–Z" },
] as const;

export function JobsScreen() {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { showAlert } = useDialog();
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<(typeof FILTERS)[number]["id"]>("ALL");
  const [employmentType, setEmploymentType] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [draftEmployment, setDraftEmployment] = useState("");
  const [draftExperience, setDraftExperience] = useState("");
  const [draftLocation, setDraftLocation] = useState("");
  const [draftSort, setDraftSort] = useState("newest");
  const [page, setPage] = useState(1);

  const extraFilterCount =
    (employmentType ? 1 : 0) +
    (experienceLevel ? 1 : 0) +
    (locationFilter.trim() ? 1 : 0) +
    (sortBy !== "newest" ? 1 : 0);

  const jobsQuery = useQuery({
    queryKey: [
      "public-jobs",
      appliedQuery,
      activeFilter,
      employmentType,
      experienceLevel,
      locationFilter,
      sortBy,
      page,
      user?.id ?? "guest",
    ],
    queryFn: () =>
      fetchPublicJobs({
        q: appliedQuery || undefined,
        workplaceType:
          activeFilter === "REMOTE" || activeFilter === "HYBRID" || activeFilter === "ON_SITE"
            ? activeFilter
            : undefined,
        featuredOnly: activeFilter === "PLUS" ? true : undefined,
        employmentType: employmentType || undefined,
        experienceLevel: experienceLevel || undefined,
        location: locationFilter.trim() || undefined,
        sort: sortBy !== "newest" ? sortBy : undefined,
        page,
        limit: 15,
      }),
  });

  const savedQuery = useQuery({
    queryKey: ["saved-jobs", user?.id],
    queryFn: () => gateway<{ jobs: SavedJobItem[] }>("job.saved.list"),
    enabled: user?.actorType === "CANDIDATE",
  });

  const savedIds = useMemo(
    () => new Set((savedQuery.data?.jobs ?? []).map((j) => j.id)),
    [savedQuery.data?.jobs],
  );

  const toggleSaveMutation = useMutation({
    mutationFn: async (job: JobSummary) => {
      if (savedIds.has(job.id)) {
        await gateway("job.unsave", { jobId: job.id });
      } else {
        await gateway("job.save", { jobId: job.id });
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["saved-jobs"] });
    },
    onError: (err: Error) => {
      showAlert("Could not update bookmark", err.message, "error");
    },
  });

  const handleToggleSave = (job: JobSummary) => {
    if (!user) {
      navigation.navigate("Login");
      return;
    }
    if (user.actorType !== "CANDIDATE") {
      showAlert("Candidate feature", "Switch to a candidate account to bookmark jobs.", "info");
      return;
    }
    toggleSaveMutation.mutate(job);
  };

  const openFilterModal = () => {
    setDraftEmployment(employmentType);
    setDraftExperience(experienceLevel);
    setDraftLocation(locationFilter);
    setDraftSort(sortBy);
    setFilterModalOpen(true);
  };

  const applyFilterModal = () => {
    setEmploymentType(draftEmployment);
    setExperienceLevel(draftExperience);
    setLocationFilter(draftLocation.trim());
    setSortBy(draftSort);
    setPage(1);
    setFilterModalOpen(false);
  };

  const resetAllFilters = () => {
    setSearchText("");
    setAppliedQuery("");
    setActiveFilter("ALL");
    setEmploymentType("");
    setExperienceLevel("");
    setLocationFilter("");
    setSortBy("newest");
    setDraftEmployment("");
    setDraftExperience("");
    setDraftLocation("");
    setDraftSort("newest");
    setPage(1);
    setFilterModalOpen(false);
  };

  const submitSearch = () => {
    setPage(1);
    setAppliedQuery(searchText.trim());
  };

  const clearSearch = () => {
    setSearchText("");
    setAppliedQuery("");
    setPage(1);
  };

  const items = jobsQuery.data?.items ?? [];

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={jobsQuery.isRefetching}
              onRefresh={() => {
                void jobsQuery.refetch();
              }}
              tintColor={colors.accent}
            />
          }
          ListHeaderComponent={
            <View style={styles.header}>
              <MotionEntrance delay={0} offsetY={12}>
                <View style={styles.brandRow}>
                  <View style={styles.brandLeft}>
                    <LogoMark size={34} />
                    <View>
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>
                        Career Square
                      </Text>
                      <Text style={[styles.tagline, { color: colors.textSecondary }]}>
                        by Unroll Loop Technologies
                      </Text>
                    </View>
                  </View>

                  {!user ? (
                    <Button
                      title="Sign in"
                      size="sm"
                      variant="secondary"
                      onPress={() => navigation.navigate("Login")}
                    />
                  ) : null}
                </View>
              </MotionEntrance>

              <MotionEntrance delay={60} offsetY={14}>
                <GlassCard highlight contentStyle={styles.heroCard}>
                  <View style={styles.liveRow}>
                    <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
                    <Text style={[styles.liveText, { color: colors.success }]}>
                      Live marketplace
                    </Text>
                  </View>
                  <Text style={[typography.h1, { color: colors.textPrimary }]}>
                    Find your next role
                  </Text>
                  <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                    {jobsQuery.data
                      ? `${jobsQuery.data.totalCount.toLocaleString()} matching opportunities`
                      : "Find work that fits where you're going."}
                  </Text>
                  {jobsQuery.data ? (
                    <View style={styles.heroStats}>
                      <View
                        style={[
                          styles.heroStatPill,
                          {
                            backgroundColor: isDark
                              ? "rgba(255,255,255,0.08)"
                              : "rgba(255,255,255,0.72)",
                          },
                        ]}
                      >
                        <Text style={[styles.heroStatVal, { color: colors.textPrimary }]}>
                          {jobsQuery.data.totalCount.toLocaleString()}
                        </Text>
                        <Text style={[styles.heroStatLbl, { color: colors.textSecondary }]}>
                          Open
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.heroStatPill,
                          {
                            backgroundColor: isDark
                              ? "rgba(255,255,255,0.08)"
                              : "rgba(255,255,255,0.72)",
                          },
                        ]}
                      >
                        <Text style={[styles.heroStatVal, { color: colors.accent }]}>
                          {items.filter((j) => j.workplaceType === "REMOTE").length}
                        </Text>
                        <Text style={[styles.heroStatLbl, { color: colors.textSecondary }]}>
                          Remote
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.heroStatPill,
                          {
                            backgroundColor: isDark
                              ? "rgba(255,255,255,0.08)"
                              : "rgba(255,255,255,0.72)",
                          },
                        ]}
                      >
                        <Text style={[styles.heroStatVal, { color: colors.info }]}>
                          {items.filter((j) => j.isPremium).length}
                        </Text>
                        <Text style={[styles.heroStatLbl, { color: colors.textSecondary }]}>
                          Plus
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </GlassCard>
              </MotionEntrance>

              <MotionEntrance delay={120} offsetY={14}>
                <GlassCard padded={false} rounded="lg" contentStyle={styles.searchCard}>
                  <Input
                    value={searchText}
                    onChangeText={setSearchText}
                    placeholder="Title, skill, or company..."
                    returnKeyType="search"
                    onSubmitEditing={submitSearch}
                    leftIcon={<Search size={17} color={colors.textTertiary} />}
                    rightSlot={
                      <View style={styles.searchRight}>
                        {searchText ? (
                          <Pressable onPress={clearSearch} hitSlop={8}>
                            <X size={16} color={colors.textTertiary} />
                          </Pressable>
                        ) : null}
                        <Pressable
                          onPress={openFilterModal}
                          hitSlop={8}
                          style={[
                            styles.filterIconBtn,
                            {
                              backgroundColor:
                                extraFilterCount > 0
                                  ? colors.accentSoft
                                  : "transparent",
                            },
                          ]}
                        >
                          <SlidersHorizontal size={16} color={colors.accent} />
                          {extraFilterCount > 0 ? (
                            <Text style={[styles.filterBadge, { color: colors.accent }]}>
                              {extraFilterCount}
                            </Text>
                          ) : null}
                        </Pressable>
                      </View>
                    }
                    style={{ backgroundColor: "transparent" }}
                  />
                </GlassCard>
              </MotionEntrance>

              <MotionEntrance delay={170} offsetY={12}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filters}
                >
                  {FILTERS.map((filter) => {
                    const active = activeFilter === filter.id;
                    return (
                      <Pressable
                        key={filter.id}
                        onPress={() => {
                          setActiveFilter(filter.id);
                          setAppliedQuery(searchText.trim());
                          setPage(1);
                        }}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active
                              ? colors.accent
                              : isDark
                                ? "rgba(255,255,255,0.08)"
                                : "rgba(255,255,255,0.7)",
                            borderColor: active
                              ? colors.accent
                              : isDark
                                ? "rgba(255,255,255,0.12)"
                                : "rgba(24,24,27,0.08)",
                          },
                        ]}
                      >
                        {filter.id === "PLUS" ? (
                          <Sparkles
                            size={12}
                            color={active ? "#ffffff" : colors.accent}
                          />
                        ) : null}
                        <Text
                          style={[
                            styles.chipLabel,
                            { color: active ? "#ffffff" : colors.textPrimary },
                          ]}
                        >
                          {filter.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </MotionEntrance>
            </View>
          }
          renderItem={({ item, index }) => (
            <MotionEntrance index={index} offsetY={16}>
              <JobCard
                job={item}
                saved={savedIds.has(item.id)}
                onToggleSave={() => handleToggleSave(item)}
                onPress={() => navigation.navigate("JobDetail", { slug: item.slug })}
              />
            </MotionEntrance>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          ListEmptyComponent={
            jobsQuery.isLoading ? (
              <View style={{ gap: 12 }}>
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </View>
            ) : jobsQuery.isError ? (
              <EmptyState
                icon={<Search size={24} color={colors.danger} />}
                title="Unable to load jobs"
                description={(jobsQuery.error as Error)?.message ?? "Check your connection and try again."}
                actionTitle="Retry"
                onAction={() => void jobsQuery.refetch()}
              />
            ) : (
              <EmptyState
                icon={<Search size={24} color={colors.textTertiary} />}
                title="No matching jobs"
                description="Try adjusting your search keywords or switching filters."
                actionTitle="Reset filters"
                onAction={resetAllFilters}
              />
            )
          }
          ListFooterComponent={
            jobsQuery.data && items.length > 0 ? (
              <View style={styles.footer}>
                {jobsQuery.data.isCapped ? (
                  <GlassCard highlight contentStyle={styles.paywallCard}>
                    <View style={styles.paywallTitleRow}>
                      <Sparkles size={16} color={colors.accent} />
                      <Text style={[typography.title, { color: colors.textPrimary }]}>
                        Unlock all {jobsQuery.data.totalCount} jobs
                      </Text>
                    </View>
                    <Text style={[typography.body, { color: colors.textSecondary }]}>
                      {jobsQuery.data.upgradeMessage ??
                        "Upgrade to Verified Plus for unlimited listings and early access."}
                    </Text>
                    <Button
                      title="View Plus Plans"
                      fullWidth
                      onPress={() =>
                        navigation.navigate("MainTabs", { screen: "Pricing" } as never)
                      }
                    />
                  </GlassCard>
                ) : null}

                <View style={styles.pagination}>
                  <Button
                    title="Previous"
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1 || jobsQuery.isFetching}
                    onPress={() => setPage((p) => Math.max(1, p - 1))}
                  />
                  <Text style={[styles.pageInfo, { color: colors.textSecondary }]}>
                    {jobsQuery.isFetching ? (
                      <ActivityIndicator size="small" color={colors.accent} />
                    ) : (
                      `Page ${page} of ${jobsQuery.data.totalPages}`
                    )}
                  </Text>
                  <Button
                    title="Next"
                    variant="secondary"
                    size="sm"
                    disabled={page >= jobsQuery.data.totalPages || jobsQuery.isFetching}
                    onPress={() => setPage((p) => p + 1)}
                  />
                </View>
              </View>
            ) : null
          }
        />

        {/* Glassy Filter & Sort Modal */}
        <Modal
          visible={filterModalOpen}
          transparent
          animationType="slide"
          statusBarTranslucent
          onRequestClose={() => setFilterModalOpen(false)}
        >
          <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setFilterModalOpen(false)}
            />
            <GlassCard
              rounded="xl"
              intensity={isDark ? 65 : 75}
              contentStyle={[
                styles.modalCard,
                {
                  backgroundColor: isDark
                    ? "rgba(20, 20, 26, 0.92)"
                    : "rgba(255, 255, 255, 0.94)",
                },
              ]}
            >
              <View style={styles.modalHeader}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  Filter & Sort
                </Text>
                <Pressable onPress={() => setFilterModalOpen(false)} hitSlop={8}>
                  <X size={20} color={colors.textSecondary} />
                </Pressable>
              </View>

              <Input
                label="Location"
                value={draftLocation}
                onChangeText={setDraftLocation}
                placeholder="City, state, or country"
              />

              <View style={styles.modalSection}>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Employment Type
                </Text>
                <View style={styles.chipGrid}>
                  {EMPLOYMENT_TYPES.map((opt) => {
                    const active = draftEmployment === opt.id;
                    return (
                      <Pressable
                        key={opt.label}
                        onPress={() => setDraftEmployment(opt.id)}
                        style={[
                          styles.modalChip,
                          {
                            backgroundColor: active
                              ? colors.accent
                              : isDark
                                ? "rgba(255,255,255,0.08)"
                                : "rgba(24,24,27,0.06)",
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: active ? "#ffffff" : colors.textPrimary,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.modalSection}>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Experience Level
                </Text>
                <View style={styles.chipGrid}>
                  {EXPERIENCE_LEVELS.map((opt) => {
                    const active = draftExperience === opt.id;
                    return (
                      <Pressable
                        key={opt.label}
                        onPress={() => setDraftExperience(opt.id)}
                        style={[
                          styles.modalChip,
                          {
                            backgroundColor: active
                              ? colors.accent
                              : isDark
                                ? "rgba(255,255,255,0.08)"
                                : "rgba(24,24,27,0.06)",
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: active ? "#ffffff" : colors.textPrimary,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.modalSection}>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Sort By
                </Text>
                <View style={styles.chipGrid}>
                  {SORT_OPTIONS.map((opt) => {
                    const active = draftSort === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        onPress={() => setDraftSort(opt.id)}
                        style={[
                          styles.modalChip,
                          {
                            backgroundColor: active
                              ? colors.accent
                              : isDark
                                ? "rgba(255,255,255,0.08)"
                                : "rgba(24,24,27,0.06)",
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: active ? "#ffffff" : colors.textPrimary,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.modalActions}>
                <Button
                  title="Reset"
                  variant="secondary"
                  style={{ flex: 1 }}
                  fullWidth
                  onPress={resetAllFilters}
                />
                <Button
                  title="Apply Filters"
                  style={{ flex: 1 }}
                  fullWidth
                  onPress={applyFilterModal}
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
  listContent: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: 110,
  },
  header: {
    gap: 14,
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  tagline: {
    fontSize: 11,
    fontWeight: "500",
  },
  heroCard: {
    gap: 8,
  },
  liveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  liveText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  heroStats: {
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
  },
  heroStatPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  heroStatVal: {
    fontSize: 14,
    fontWeight: "800",
  },
  heroStatLbl: {
    fontSize: 11,
    fontWeight: "500",
  },
  subtitle: {
    fontSize: 13,
    fontWeight: "500",
  },
  searchCard: {
    padding: 4,
  },
  searchRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  filterIconBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  filterBadge: {
    fontSize: 11,
    fontWeight: "800",
  },
  filters: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  footer: {
    marginTop: 18,
    gap: 14,
  },
  paywallCard: {
    gap: 10,
  },
  paywallTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pageInfo: {
    fontSize: 13,
    fontWeight: "600",
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    padding: spacing[4],
    paddingBottom: spacing[6],
  },
  modalCard: {
    gap: 14,
    padding: spacing[5],
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalSection: {
    gap: 8,
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  modalChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
});

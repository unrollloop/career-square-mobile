import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Bookmark, Clock, MapPin, Trash2 } from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { spacing, typography } from "../theme/tokens";
import { gateway } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import { formatRelativeTime, humanizeEnum } from "../lib/format";
import type { SavedJobItem } from "../lib/types";
import type { RootStackParamList } from "../navigation/types";
import { GlassBackground } from "../components/GlassBackground";
import { GlassCard } from "../components/GlassCard";
import { MotionEntrance } from "../components/MotionEntrance";
import { SpringPressable } from "../components/SpringPressable";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import { SkeletonCard } from "../components/SkeletonCard";
import { useDialog } from "../components/GlassDialog";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function SavedJobsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { showAlert } = useDialog();
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();

  const savedQuery = useQuery({
    queryKey: ["saved-jobs", user?.id],
    queryFn: () => gateway<{ jobs: SavedJobItem[] }>("job.saved.list"),
    enabled: user?.actorType === "CANDIDATE",
  });

  const unsaveMutation = useMutation({
    mutationFn: (jobId: string) => gateway("job.unsave", { jobId }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["saved-jobs"] }),
    onError: (err: Error) => showAlert("Error", err.message, "error"),
  });

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.header}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>Saved Jobs</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Roles you bookmarked to revisit
          </Text>
        </View>

        {!user ? (
          <EmptyState
            icon={<Bookmark size={24} color={colors.accent} />}
            title="Sign in to view saved jobs"
            description="Bookmark roles across web and mobile with your Career Square account."
            actionTitle="Sign in"
            onAction={() => navigation.navigate("Login")}
          />
        ) : user.actorType !== "CANDIDATE" ? (
          <EmptyState
            icon={<Bookmark size={24} color={colors.textTertiary} />}
            title="Candidate feature"
            description="Saved jobs are available for candidate accounts."
          />
        ) : (
          <FlatList
            data={savedQuery.data?.jobs ?? []}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={savedQuery.isRefetching}
                onRefresh={() => void savedQuery.refetch()}
                tintColor={colors.accent}
              />
            }
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            renderItem={({ item, index }) => (
              <MotionEntrance index={index}>
                <SpringPressable
                  onPress={() => navigation.navigate("JobDetail", { slug: item.slug })}
                >
                  <GlassCard contentStyle={{ gap: 10 }}>
                    <View style={styles.row}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>
                          {item.companyName}
                        </Text>
                        <Text style={[typography.title, { color: colors.textPrimary }]}>
                          {item.title}
                        </Text>
                      </View>
                      <Button
                        title=""
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 size={16} color={colors.danger} />}
                        onPress={() => unsaveMutation.mutate(item.id)}
                      />
                    </View>
                    <View style={styles.meta}>
                      {item.location ? (
                        <View style={styles.metaItem}>
                          <MapPin size={13} color={colors.textTertiary} />
                          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                            {item.location}
                          </Text>
                        </View>
                      ) : null}
                      {item.workplaceType ? (
                        <Badge label={humanizeEnum(item.workplaceType)} tone="neutral" />
                      ) : null}
                      <View style={styles.metaItem}>
                        <Clock size={12} color={colors.textTertiary} />
                        <Text style={[styles.metaText, { color: colors.textTertiary }]}>
                          Saved {formatRelativeTime(item.savedAt)}
                        </Text>
                      </View>
                    </View>
                  </GlassCard>
                </SpringPressable>
              </MotionEntrance>
            )}
            ListEmptyComponent={
              savedQuery.isLoading ? (
                <View style={{ gap: 12 }}>
                  <SkeletonCard />
                  <SkeletonCard />
                </View>
              ) : (
                <EmptyState
                  icon={<Bookmark size={24} color={colors.textTertiary} />}
                  title="No saved jobs yet"
                  description="Tap the bookmark icon on any listing to save it here."
                  actionTitle="Browse jobs"
                  onAction={() => navigation.navigate("MainTabs", { screen: "Jobs" } as never)}
                />
              )
            }
          />
        )}
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[3],
    gap: 2,
  },
  sub: { fontSize: 13, fontWeight: "500" },
  list: {
    paddingHorizontal: spacing[4],
    paddingBottom: 110,
  },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12 },
});

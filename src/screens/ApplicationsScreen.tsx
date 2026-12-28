import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Clock, FileText } from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { spacing, typography } from "../theme/tokens";
import { gateway } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import { formatRelativeTime, humanizeEnum } from "../lib/format";
import type { ApplicationItem } from "../lib/types";
import type { RootStackParamList } from "../navigation/types";
import { GlassBackground } from "../components/GlassBackground";
import { GlassCard } from "../components/GlassCard";
import { MotionEntrance } from "../components/MotionEntrance";
import { SpringPressable } from "../components/SpringPressable";
import { Badge, getApplicationStageTone } from "../components/Badge";
import { ApplicationStageStepper } from "../components/ApplicationStageStepper";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import { SkeletonCard } from "../components/SkeletonCard";
import { useDialog } from "../components/GlassDialog";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ApplicationsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { showAlert, showDialog } = useDialog();
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();

  const appsQuery = useQuery({
    queryKey: ["applications", user?.id],
    queryFn: () => gateway<{ applications: ApplicationItem[] }>("application.list"),
    enabled: user?.actorType === "CANDIDATE",
  });

  const withdrawMutation = useMutation({
    mutationFn: (applicationId: string) =>
      gateway("application.withdraw", { applicationId }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["applications"] }),
    onError: (err: Error) => showAlert("Error", err.message, "error"),
  });

  const confirmWithdraw = (item: ApplicationItem) => {
    showDialog({
      title: "Withdraw application?",
      message: `Are you sure you want to withdraw from ${item.jobTitle}?`,
      tone: "warning",
      cancelLabel: "Cancel",
      confirmLabel: "Withdraw",
      danger: true,
      onConfirm: () => withdrawMutation.mutate(item.id),
    });
  };

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.header}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>Applications</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Track every stage of your job pipeline
          </Text>
        </View>

        {!user ? (
          <EmptyState
            icon={<FileText size={24} color={colors.accent} />}
            title="Sign in to track applications"
            description="Follow screening, interviews, and offers in real time."
            actionTitle="Sign in"
            onAction={() => navigation.navigate("Login")}
          />
        ) : user.actorType !== "CANDIDATE" ? (
          <EmptyState
            icon={<FileText size={24} color={colors.textTertiary} />}
            title="Candidate feature"
            description="Application tracking is available for candidate accounts."
          />
        ) : (
          <FlatList
            data={appsQuery.data?.applications ?? []}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={appsQuery.isRefetching}
                onRefresh={() => void appsQuery.refetch()}
                tintColor={colors.accent}
              />
            }
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            renderItem={({ item, index }) => {
              const canWithdraw = !["WITHDRAWN", "REJECTED", "HIRED"].includes(item.status);
              return (
                <MotionEntrance index={index}>
                  <SpringPressable
                    onPress={() => navigation.navigate("JobDetail", { slug: item.jobSlug })}
                  >
                    <GlassCard contentStyle={{ gap: 10 }}>
                      <View style={styles.row}>
                        <Text
                          style={[typography.title, { color: colors.textPrimary, flex: 1 }]}
                          numberOfLines={2}
                        >
                          {item.jobTitle}
                        </Text>
                        <Badge
                          label={humanizeEnum(item.status)}
                          tone={getApplicationStageTone(item.status)}
                        />
                      </View>
                      <ApplicationStageStepper status={item.status} />
                      {item.coverNote ? (
                        <Text
                          style={[typography.body, { color: colors.textSecondary }]}
                          numberOfLines={2}
                        >
                          {item.coverNote}
                        </Text>
                      ) : null}
                      <View style={styles.footer}>
                        <View style={styles.timeRow}>
                          <Clock size={12} color={colors.textTertiary} />
                          <Text style={[styles.metaText, { color: colors.textTertiary }]}>
                            Updated {formatRelativeTime(item.updatedAt)}
                          </Text>
                        </View>
                        {canWithdraw ? (
                          <Button
                            title="Withdraw"
                            variant="outline"
                            size="sm"
                            onPress={() => confirmWithdraw(item)}
                          />
                        ) : null}
                      </View>
                    </GlassCard>
                  </SpringPressable>
                </MotionEntrance>
              );
            }}
            ListEmptyComponent={
              appsQuery.isLoading ? (
                <View style={{ gap: 12 }}>
                  <SkeletonCard />
                  <SkeletonCard />
                </View>
              ) : (
                <EmptyState
                  icon={<FileText size={24} color={colors.textTertiary} />}
                  title="No applications yet"
                  description="Apply to roles directly or track external portal applications here."
                  actionTitle="Explore jobs"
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
  list: { paddingHorizontal: spacing[4], paddingBottom: 110 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12 },
});

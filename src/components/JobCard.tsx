import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  BadgeCheck,
  Bookmark,
  Clock,
  MapPin,
  Sparkles,
} from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius } from "../theme/tokens";
import type { JobSummary } from "../lib/types";
import {
  formatExperience,
  formatRelativeTime,
  formatSalary,
  getInitials,
  humanizeEnum,
} from "../lib/format";
import { Badge } from "./Badge";
import { GlassCard } from "./GlassCard";
import { SpringPressable } from "./SpringPressable";

interface JobCardProps {
  job: JobSummary;
  onPress: () => void;
  saved?: boolean;
  onToggleSave?: () => void;
}

export function JobCard({ job, onPress, saved = false, onToggleSave }: JobCardProps) {
  const { colors, isDark } = useTheme();
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const experience = formatExperience(job.experienceMin, job.experienceMax);

  return (
    <SpringPressable onPress={onPress} scaleTo={0.975}>
      <GlassCard highlight={job.isPremium} contentStyle={styles.content}>
        <View style={styles.header}>
          <LinearGradient
            colors={
              job.isPremium
                ? ["#3b82f6", "#1d4ed8"]
                : isDark
                  ? ["rgba(59,130,246,0.22)", "rgba(99,102,241,0.18)"]
                  : ["rgba(37,99,235,0.12)", "rgba(99,102,241,0.10)"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.monogram,
              {
                borderColor: job.isPremium
                  ? "rgba(255,255,255,0.35)"
                  : isDark
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(37,99,235,0.18)",
              },
            ]}
          >
            <Text
              style={[
                styles.monogramText,
                { color: job.isPremium ? "#ffffff" : colors.accentText },
              ]}
            >
              {getInitials(job.companyName)}
            </Text>
          </LinearGradient>

          <View style={styles.titleBlock}>
            <View style={styles.companyRow}>
              <Text
                style={[styles.company, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {job.companyName}
              </Text>
              {job.companyVerified ? (
                <BadgeCheck size={14} color={colors.accent} />
              ) : null}
            </View>
            <Text
              style={[styles.title, { color: colors.textPrimary }]}
              numberOfLines={2}
            >
              {job.title}
            </Text>
          </View>

          {onToggleSave ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onToggleSave();
              }}
              hitSlop={10}
              style={[
                styles.saveBtn,
                {
                  backgroundColor: saved
                    ? colors.accentSoft
                    : isDark
                      ? "rgba(255,255,255,0.06)"
                      : "rgba(24,24,27,0.04)",
                },
              ]}
              accessibilityLabel={saved ? "Remove bookmark" : "Save job"}
            >
              <Bookmark
                size={16}
                color={saved ? colors.accent : colors.textTertiary}
                fill={saved ? colors.accent : "none"}
              />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          {job.location ? (
            <View style={styles.metaItem}>
              <MapPin size={13} color={colors.textTertiary} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                {job.location}
              </Text>
            </View>
          ) : null}
          <View style={styles.metaItem}>
            <Clock size={13} color={colors.textTertiary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {formatRelativeTime(job.publishedAt)}
            </Text>
          </View>
        </View>

        <View style={styles.badges}>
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
          {experience ? <Badge label={experience} tone="neutral" /> : null}
        </View>

        {job.skills.length > 0 ? (
          <View style={styles.skills}>
            {job.skills.slice(0, 3).map((skill) => (
              <View
                key={skill}
                style={[
                  styles.skillChip,
                  {
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.06)"
                      : "rgba(24,24,27,0.045)",
                  },
                ]}
              >
                <Text style={[styles.skillText, { color: colors.textSecondary }]}>
                  {skill}
                </Text>
              </View>
            ))}
            {job.skills.length > 3 ? (
              <Text style={[styles.moreSkills, { color: colors.textTertiary }]}>
                +{job.skills.length - 3}
              </Text>
            ) : null}
          </View>
        ) : null}

        {salary ? (
          <View
            style={[
              styles.footer,
              {
                borderTopColor: isDark
                  ? "rgba(255,255,255,0.08)"
                  : "rgba(24,24,27,0.07)",
              },
            ]}
          >
            <Text style={[styles.salary, { color: colors.textPrimary }]}>{salary}</Text>
            <Text style={[styles.salarySub, { color: colors.textTertiary }]}>per year</Text>
          </View>
        ) : null}
      </GlassCard>
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  monogram: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  monogramText: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  companyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  company: {
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  saveBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "70%",
  },
  metaText: {
    fontSize: 12,
    fontWeight: "500",
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  skills: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  skillChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.xs,
  },
  skillText: {
    fontSize: 11,
    fontWeight: "500",
  },
  moreSkills: {
    fontSize: 11,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  salary: {
    fontSize: 14,
    fontWeight: "700",
  },
  salarySub: {
    fontSize: 11,
  },
});

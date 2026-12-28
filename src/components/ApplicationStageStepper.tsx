import { StyleSheet, Text, View } from "react-native";
import { Check } from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius } from "../theme/tokens";

const STAGES = [
  { key: "APPLIED", label: "Applied" },
  { key: "SCREENING", label: "Screen" },
  { key: "SHORTLISTED", label: "Shortlist" },
  { key: "INTERVIEW", label: "Interview" },
  { key: "OFFER", label: "Offer" },
] as const;

interface ApplicationStageStepperProps {
  status: string;
}

export function ApplicationStageStepper({ status }: ApplicationStageStepperProps) {
  const { colors, isDark } = useTheme();
  const isClosed = status === "REJECTED" || status === "WITHDRAWN";
  const mappedStatus = status === "HIRED" ? "OFFER" : status;
  const activeIdx = STAGES.findIndex((s) => s.key === mappedStatus);

  return (
    <View style={styles.container}>
      {STAGES.map((stage, idx) => {
        const done = !isClosed && activeIdx >= idx;
        const current = !isClosed && activeIdx === idx;
        const dotBg = done
          ? colors.accent
          : isClosed
            ? colors.dangerSoft
            : isDark
              ? "rgba(255,255,255,0.08)"
              : "rgba(24,24,27,0.08)";

        return (
          <View key={stage.key} style={styles.step}>
            <View style={styles.nodeRow}>
              {idx > 0 ? (
                <View
                  style={[
                    styles.line,
                    {
                      backgroundColor:
                        !isClosed && activeIdx >= idx
                          ? colors.accent
                          : isDark
                            ? "rgba(255,255,255,0.10)"
                            : "rgba(24,24,27,0.10)",
                    },
                  ]}
                />
              ) : (
                <View style={styles.lineSpacer} />
              )}

              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: dotBg,
                    borderColor: current ? colors.accentHover : "transparent",
                    borderWidth: current ? 2 : 0,
                  },
                ]}
              >
                {done ? (
                  <Check size={10} color="#ffffff" strokeWidth={3} />
                ) : null}
              </View>

              {idx < STAGES.length - 1 ? (
                <View
                  style={[
                    styles.line,
                    {
                      backgroundColor:
                        !isClosed && activeIdx > idx
                          ? colors.accent
                          : isDark
                            ? "rgba(255,255,255,0.10)"
                            : "rgba(24,24,27,0.10)",
                    },
                  ]}
                />
              ) : (
                <View style={styles.lineSpacer} />
              )}
            </View>

            <Text
              style={[
                styles.label,
                {
                  color: current
                    ? colors.accent
                    : done
                      ? colors.textPrimary
                      : colors.textTertiary,
                  fontWeight: current ? "700" : "500",
                },
              ]}
              numberOfLines={1}
            >
              {stage.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingTop: 4,
  },
  step: {
    flex: 1,
    alignItems: "center",
    gap: 5,
  },
  nodeRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  line: {
    flex: 1,
    height: 2,
    borderRadius: 1,
  },
  lineSpacer: {
    flex: 1,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
  },
});

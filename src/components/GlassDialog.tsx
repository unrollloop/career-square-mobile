import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Animated, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius, spacing, typography } from "../theme/tokens";
import { GlassCard } from "./GlassCard";
import { Button } from "./Button";

export type DialogTone = "info" | "success" | "warning" | "error";

export interface DialogButton {
  label: string;
  variant?: "primary" | "secondary" | "outline" | "danger";
  onPress?: () => void;
}

export interface DialogOptions {
  title: string;
  message: string;
  tone?: DialogTone;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  buttons?: DialogButton[];
}

interface DialogContextValue {
  showDialog: (options: DialogOptions) => void;
  showAlert: (title: string, message: string, tone?: DialogTone) => void;
  hideDialog: () => void;
}

const DialogContext = createContext<DialogContextValue>({
  showDialog: () => {},
  showAlert: () => {},
  hideDialog: () => {},
});

export function useDialog(): DialogContextValue {
  return useContext(DialogContext);
}

export function GlassDialogProvider({ children }: { children: ReactNode }) {
  const { colors, isDark } = useTheme();
  const [dialog, setDialog] = useState<DialogOptions | null>(null);
  const scale = useRef(new Animated.Value(0.92)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const hideDialog = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.94,
        duration: 140,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setDialog(null);
    });
  }, [opacity, scale]);

  const showDialog = useCallback((options: DialogOptions) => {
    setDialog(options);
  }, []);

  const showAlert = useCallback(
    (title: string, message: string, tone: DialogTone = "info") => {
      setDialog({ title, message, tone, confirmLabel: "Got it" });
    },
    [],
  );

  useEffect(() => {
    if (!dialog) return;
    scale.setValue(0.9);
    opacity.setValue(0);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        damping: 16,
        stiffness: 220,
        mass: 0.85,
        useNativeDriver: true,
      }),
    ]).start();
  }, [dialog, opacity, scale]);

  const tone: DialogTone = dialog?.tone ?? (dialog?.danger ? "error" : "info");
  const toneConfig = {
    info: { Icon: Info, color: colors.accent, bg: colors.accentSoft },
    success: { Icon: CheckCircle2, color: colors.success, bg: colors.successSoft },
    warning: { Icon: AlertTriangle, color: colors.warning, bg: colors.warningSoft },
    error: { Icon: AlertCircle, color: colors.danger, bg: colors.dangerSoft },
  }[tone];
  const ToneIcon = toneConfig.Icon;

  const buttons: DialogButton[] =
    dialog?.buttons && dialog.buttons.length > 0
      ? dialog.buttons
      : dialog?.cancelLabel
        ? [
            {
              label: dialog.cancelLabel,
              variant: "secondary",
              onPress: dialog.onCancel,
            },
            {
              label: dialog.confirmLabel ?? "Confirm",
              variant: dialog.danger ? "danger" : "primary",
              onPress: dialog.onConfirm,
            },
          ]
        : [
            {
              label: dialog?.confirmLabel ?? "OK",
              variant: dialog?.danger ? "danger" : "primary",
              onPress: dialog?.onConfirm,
            },
          ];

  return (
    <DialogContext.Provider value={{ showDialog, showAlert, hideDialog }}>
      {children}

      <Modal
        visible={Boolean(dialog)}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => {
          dialog?.onCancel?.();
          hideDialog();
        }}
      >
        <Animated.View
          style={[
            styles.backdrop,
            { backgroundColor: colors.overlay, opacity },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              dialog?.onCancel?.();
              hideDialog();
            }}
          />

          <Animated.View
            style={[
              styles.cardWrap,
              {
                opacity,
                transform: [{ scale }],
              },
            ]}
          >
            <GlassCard
              rounded="xl"
              intensity={isDark ? 65 : 75}
              highlight={tone === "error" || tone === "success"}
              contentStyle={[
                styles.card,
                {
                  backgroundColor: isDark
                    ? "rgba(20, 20, 26, 0.88)"
                    : "rgba(255, 255, 255, 0.92)",
                },
              ]}
            >
              <View style={styles.headerRow}>
                <View style={[styles.iconBadge, { backgroundColor: toneConfig.bg }]}>
                  <ToneIcon size={20} color={toneConfig.color} />
                </View>

                <Pressable
                  onPress={() => {
                    dialog?.onCancel?.();
                    hideDialog();
                  }}
                  hitSlop={10}
                  style={[
                    styles.closeBtn,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.08)"
                        : "rgba(24,24,27,0.06)",
                    },
                  ]}
                  accessibilityLabel="Close dialog"
                >
                  <X size={16} color={colors.textSecondary} />
                </Pressable>
              </View>

              <View style={styles.textBlock}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {dialog?.title}
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 21 }]}>
                  {dialog?.message}
                </Text>
              </View>

              <View style={styles.actions}>
                {buttons.map((btn, idx) => (
                  <Button
                    key={`${btn.label}-${idx}`}
                    title={btn.label}
                    variant={btn.variant ?? "primary"}
                    fullWidth
                    style={{ flex: 1 }}
                    onPress={() => {
                      const action = btn.onPress;
                      hideDialog();
                      action?.();
                    }}
                  />
                ))}
              </View>
            </GlassCard>
          </Animated.View>
        </Animated.View>
      </Modal>
    </DialogContext.Provider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing[5],
  },
  cardWrap: {
    width: "100%",
    maxWidth: 380,
  },
  card: {
    gap: 14,
    padding: spacing[5],
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  textBlock: {
    gap: 6,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
});

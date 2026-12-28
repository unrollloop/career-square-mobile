import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Check, Sparkles, Tag, X } from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius, spacing, typography } from "../theme/tokens";
import { fetchPricing, gateway } from "../lib/api";
import { startPlanCheckout } from "../lib/checkout";
import { useAuth } from "../lib/AuthContext";
import { formatPrice } from "../lib/format";
import type { PricingPlan } from "../lib/types";
import type { RootStackParamList } from "../navigation/types";
import { GlassBackground } from "../components/GlassBackground";
import { GlassCard } from "../components/GlassCard";
import { MotionEntrance } from "../components/MotionEntrance";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { useDialog } from "../components/GlassDialog";

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface AppliedCoupon {
  code: string;
  discountType: string;
  discountValue: number;
  planCode: string;
  isFree: boolean;
}

function humanizeFeature(feature: string): string {
  const map: Record<string, string> = {
    "candidate.job.apply": "Job applications per month",
    "resume.storage": "Resume versions stored",
    "ai.resume.screen": "AI resume parsing & screening",
    "ai.resume.jd_match": "AI job match score analysis",
    "ai.analytics": "Advanced candidate & market analytics",
    "ai.jd.generate": "AI job description generator",
    "candidate.premium_jobs": "Direct access to external company portals",
    "vendor.job.post": "Job postings per month",
    "vendor.custom_apply_link": "Custom external apply links",
    "ai.candidate.compare": "AI candidate comparison matrix",
    "vendor.applicants.export": "One-click applicant ZIP & CSV exports",
  };
  if (map[feature]) return map[feature];
  return feature
    .replace(/^candidate\./, "")
    .replace(/^vendor\./, "")
    .replace(/^ai\./, "AI ")
    .replace(/\./g, " ");
}

function computeDiscountedAmount(
  amount: number,
  coupon: AppliedCoupon | null,
): { finalAmount: number; saved: number } {
  if (!coupon || amount <= 0) return { finalAmount: amount, saved: 0 };
  const saved =
    coupon.discountType === "PERCENTAGE"
      ? Math.round((amount * coupon.discountValue) / 100)
      : Math.min(amount, coupon.discountValue);
  return { finalAmount: Math.max(0, amount - saved), saved };
}

export function PricingScreen() {
  const { colors, isDark } = useTheme();
  const { user, refresh } = useAuth();
  const { showAlert } = useDialog();
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();

  const [audience, setAudience] = useState<"candidates" | "vendors">(
    user?.actorType === "VENDOR_MEMBER" ? "vendors" : "candidates",
  );
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [checkingOutPlan, setCheckingOutPlan] = useState<string | null>(null);

  const pricingQuery = useQuery({
    queryKey: ["public-pricing", audience],
    queryFn: () => fetchPricing(audience),
  });

  const validateMutation = useMutation({
    mutationFn: async () => {
      const plan = pricingQuery.data?.plans.find((p) => (p.price?.amount ?? 0) > 0);
      if (!plan) throw new Error("No paid plan available to test coupon");
      const res = await gateway<{
        valid: boolean;
        discountAmount: number;
        finalAmount: number;
        isFree: boolean;
        coupon: { code: string; discountType: string; discountValue: number };
      }>("billing.coupon.validate", {
        couponCode: couponCode.trim().toUpperCase(),
        planCode: plan.code,
        subjectType: plan.subjectType,
      });
      return { res, planCode: plan.code };
    },
    onSuccess: ({ res, planCode }) => {
      setAppliedCoupon({
        code: res.coupon.code,
        discountType: res.coupon.discountType,
        discountValue: res.coupon.discountValue,
        planCode,
        isFree: res.isFree,
      });
      setCouponMessage(
        res.isFree
          ? `${res.coupon.code} applied — 100% FREE!`
          : `${res.coupon.code} applied — saves ${
              res.coupon.discountType === "PERCENTAGE"
                ? `${res.coupon.discountValue}%`
                : formatPrice(res.discountAmount)
            }`,
      );
    },
    onError: (err: Error) => {
      setAppliedCoupon(null);
      setCouponMessage(null);
      showAlert("Invalid coupon", err.message, "error");
    },
  });

  const handleCheckout = async (plan: PricingPlan) => {
    if (!user) {
      navigation.navigate("Login");
      return;
    }

    if (!user.actorId || user.actorType === "ADMIN") {
      showAlert(
        "Subscription not needed",
        "Admin accounts already have full access and don't require a plan. Sign in with a Candidate or Vendor account to upgrade.",
        "info",
      );
      return;
    }

    const expectedSubject = user.actorType === "VENDOR_MEMBER" ? "VENDOR" : "CANDIDATE";
    if (plan.subjectType !== expectedSubject) {
      showAlert(
        "Plan mismatch",
        `This is a ${plan.subjectType.toLowerCase()} plan. Switch to the ${expectedSubject.toLowerCase()}s tab to view your eligible plans.`,
        "warning",
      );
      return;
    }

    setCheckingOutPlan(plan.code);
    try {
      const outcome = await startPlanCheckout(
        plan.code,
        plan.subjectType,
        appliedCoupon?.code,
      );
      if (outcome.activated) {
        await Promise.all([
          refresh(),
          queryClient.invalidateQueries({ queryKey: ["account-usage"] }),
          queryClient.invalidateQueries({ queryKey: ["public-jobs"] }),
          queryClient.invalidateQueries({ queryKey: ["public-job"] }),
        ]);
        setAppliedCoupon(null);
        setCouponCode("");
        setCouponMessage(null);
        showAlert(
          "Plan activated!",
          outcome.freeWithCoupon
            ? `${plan.name} was activated for free with your coupon.`
            : `You're now upgraded to ${plan.name}.`,
          "success",
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Checkout failed";
      if (msg !== "Payment cancelled") {
        const friendly =
          msg.toLowerCase().includes("actor required")
            ? "This account type isn't linked to a Candidate or Vendor profile yet. Sign in with a Candidate or Vendor account to upgrade."
            : msg;
        showAlert("Checkout error", friendly, "error");
      }
    } finally {
      setCheckingOutPlan(null);
    }
  };

  const plans = pricingQuery.data?.plans ?? [];

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <MotionEntrance delay={0}>
            <View style={styles.header}>
              <Text style={[typography.h1, { color: colors.textPrimary }]}>Plans</Text>
              <Text style={[styles.sub, { color: colors.textSecondary }]}>
                Upgrade directly in-app with Razorpay or coupons
              </Text>
            </View>
          </MotionEntrance>

          <MotionEntrance delay={60}>
            <GlassCard padded={false} rounded="full" contentStyle={styles.segment}>
              {(["candidates", "vendors"] as const).map((tab) => {
                const active = audience === tab;
                return (
                  <Pressable
                    key={tab}
                    onPress={() => {
                      setAudience(tab);
                      setAppliedCoupon(null);
                      setCouponMessage(null);
                    }}
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor: active ? colors.accent : "transparent",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentLabel,
                        { color: active ? "#ffffff" : colors.textSecondary },
                      ]}
                    >
                      {tab === "candidates" ? "Candidates" : "Vendors"}
                    </Text>
                  </Pressable>
                );
              })}
            </GlassCard>
          </MotionEntrance>

          <MotionEntrance delay={110}>
            <GlassCard contentStyle={{ gap: 10 }}>
              <View style={styles.couponTitle}>
                <Tag size={15} color={colors.accent} />
                <Text style={[typography.title, { color: colors.textPrimary }]}>
                  Have a coupon code?
                </Text>
              </View>
              <View style={styles.couponRow}>
                <View style={{ flex: 1 }}>
                  <Input
                    value={couponCode}
                    onChangeText={setCouponCode}
                    placeholder="ENTER CODE"
                    autoCapitalize="characters"
                    rightSlot={
                      appliedCoupon ? (
                        <Pressable
                          onPress={() => {
                            setAppliedCoupon(null);
                            setCouponCode("");
                            setCouponMessage(null);
                          }}
                          hitSlop={8}
                        >
                          <X size={15} color={colors.textTertiary} />
                        </Pressable>
                      ) : null
                    }
                  />
                </View>
                <Button
                  title="Apply"
                  size="md"
                  loading={validateMutation.isPending}
                  disabled={!couponCode.trim()}
                  onPress={() => validateMutation.mutate()}
                />
              </View>
              {couponMessage ? (
                <Text style={[typography.caption, { color: colors.success }]}>
                  {couponMessage}
                </Text>
              ) : null}
            </GlassCard>
          </MotionEntrance>

          {pricingQuery.isLoading ? (
            <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 24 }} />
          ) : (
            plans.map((plan, index) => {
              const isHighlight = plan.code !== "FREE";
              const rawAmount = plan.price?.amount ?? 0;
              const { finalAmount, saved } = computeDiscountedAmount(
                rawAmount,
                appliedCoupon,
              );
              const priceLabel = plan.price
                ? formatPrice(finalAmount, plan.price.currency)
                : "Free";
              const isBusy = checkingOutPlan === plan.code;

              return (
                <MotionEntrance key={plan.id} index={index + 1}>
                  <GlassCard highlight={isHighlight} contentStyle={styles.planCard}>
                    <View style={styles.planHeader}>
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={[typography.h3, { color: colors.textPrimary }]}>
                          {plan.name}
                        </Text>
                        {plan.description ? (
                          <Text style={[typography.body, { color: colors.textSecondary }]}>
                            {plan.description}
                          </Text>
                        ) : null}
                      </View>
                      {isHighlight ? (
                        <Badge
                          label="Popular"
                          tone="accent"
                          icon={<Sparkles size={11} color={colors.accentText} />}
                        />
                      ) : null}
                    </View>

                    <View style={styles.priceRow}>
                      {saved > 0 ? (
                        <Text style={[styles.strikePrice, { color: colors.textTertiary }]}>
                          {formatPrice(rawAmount, plan.price?.currency)}
                        </Text>
                      ) : null}
                      <Text style={[styles.price, { color: colors.textPrimary }]}>
                        {priceLabel}
                      </Text>
                      {plan.price && rawAmount > 0 ? (
                        <Text style={[styles.interval, { color: colors.textTertiary }]}>
                          / {plan.price.billingInterval > 1 ? `${plan.price.billingInterval} mos` : "month"}
                        </Text>
                      ) : null}
                    </View>

                    {plan.entitlements.length > 0 ? (
                      <View style={styles.features}>
                        {plan.entitlements.map((ent) => (
                          <View key={ent.feature} style={styles.featureRow}>
                            <Check size={15} color={colors.success} />
                            <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>
                              {humanizeFeature(ent.feature)}
                              {ent.limitType === "UNLIMITED"
                                ? " · Unlimited"
                                : ent.limitValue != null
                                  ? ` · ${ent.limitValue}`
                                  : ""}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    <Button
                      title={
                        plan.code === "FREE"
                          ? "Included Free"
                          : finalAmount === 0 && appliedCoupon
                            ? "Activate Free with Coupon"
                            : user
                              ? "Upgrade Now"
                              : "Sign in to Upgrade"
                      }
                      variant={isHighlight ? "primary" : "secondary"}
                      fullWidth
                      loading={isBusy}
                      disabled={plan.code === "FREE" || (Boolean(checkingOutPlan) && !isBusy)}
                      onPress={() => void handleCheckout(plan)}
                      style={{
                        backgroundColor:
                          plan.code === "FREE" && isDark
                            ? "rgba(255,255,255,0.05)"
                            : undefined,
                      }}
                    />
                  </GlassCard>
                </MotionEntrance>
              );
            })
          )}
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
  header: { gap: 2 },
  sub: { fontSize: 13, fontWeight: "500" },
  segment: {
    flexDirection: "row",
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentLabel: { fontSize: 13, fontWeight: "600" },
  couponTitle: { flexDirection: "row", alignItems: "center", gap: 6 },
  couponRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  planCard: { gap: 14 },
  planHeader: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  strikePrice: {
    fontSize: 16,
    fontWeight: "600",
    textDecorationLine: "line-through",
  },
  price: { fontSize: 28, fontWeight: "800", letterSpacing: -0.6 },
  interval: { fontSize: 13, fontWeight: "500" },
  features: { gap: 8 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 8 },
});

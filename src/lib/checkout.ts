import { Linking, Platform } from "react-native";
import { gateway } from "./api";

interface CheckoutResult {
  checkoutId: string;
  checkoutUrl?: string;
  provider?: string;
  planCode: string;
  subjectType: string;
  activated?: boolean;
  freeWithCoupon?: boolean;
  razorpay?: {
    keyId: string;
    orderId: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    prefill?: { email?: string; name?: string };
  };
}

interface RazorpayWindow {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
}

function loadRazorpayScript(): Promise<void> {
  if (Platform.OS !== "web" || typeof document === "undefined") {
    return Promise.reject(new Error("Razorpay web script unavailable on native"));
  }
  const win = window as unknown as RazorpayWindow;
  if (win.Razorpay) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay checkout"));
    document.body.appendChild(script);
  });
}

export async function startPlanCheckout(
  planCode: string,
  subjectType: "CANDIDATE" | "VENDOR",
  couponCode?: string,
): Promise<{ activated: boolean; freeWithCoupon?: boolean }> {
  const result = await gateway<CheckoutResult>("billing.checkout", {
    planCode,
    subjectType,
    ...(couponCode ? { couponCode: couponCode.trim().toUpperCase() } : {}),
  });

  if (result.freeWithCoupon || result.activated) {
    return { activated: true, freeWithCoupon: result.freeWithCoupon };
  }

  if (result.provider === "mock") {
    await gateway("billing.complete", { checkoutId: result.checkoutId });
    return { activated: true };
  }

  if (result.provider === "razorpay" && result.razorpay) {
    if (Platform.OS === "web") {
      await loadRazorpayScript();
      const win = window as unknown as RazorpayWindow;
      await new Promise<void>((resolve, reject) => {
        const rzp = new win.Razorpay!({
          key: result.razorpay!.keyId,
          amount: result.razorpay!.amount,
          currency: result.razorpay!.currency,
          name: result.razorpay!.name,
          description: result.razorpay!.description,
          order_id: result.razorpay!.orderId,
          prefill: result.razorpay!.prefill,
          theme: { color: "#2563eb" },
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
            try {
              await gateway("billing.complete", {
                checkoutId: result.checkoutId,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpaySignature: response.razorpay_signature,
              });
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: {
            ondismiss: () => reject(new Error("Payment cancelled")),
          },
        });
        rzp.open();
      });
      return { activated: true };
    }

    if (result.checkoutUrl) {
      await Linking.openURL(result.checkoutUrl);
      return { activated: false };
    }

    throw new Error(
      "In-app card checkout requires the Razorpay native SDK build. Use a 100% coupon here or complete payment on the web app.",
    );
  }

  if (result.checkoutUrl) {
    await Linking.openURL(result.checkoutUrl);
    return { activated: false };
  }

  throw new Error("Checkout could not be started");
}

import { Platform } from "react-native";
import type {
  JobDetail,
  PricingPlan,
  PublicJobsResponse,
  SessionUser,
} from "./types";

function resolveApiBase(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, "");

  // On local web dev, route through Metro's /career/v1 proxy if configured
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1")
  ) {
    return configured ? "/career/v1" : "";
  }

  return configured ?? "";
}

function resolveSiteUrl(): string {
  const configured = process.env.EXPO_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;

  const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (apiUrl) {
    try {
      return new URL(apiUrl).origin;
    } catch {
      return "";
    }
  }
  return "";
}

export const API_BASE = resolveApiBase();
export const SITE_URL = resolveSiteUrl();

function requireApiBase(): string {
  if (!API_BASE) {
    throw new Error(
      "API base URL is not configured. Set EXPO_PUBLIC_API_URL in your environment.",
    );
  }
  return API_BASE;
}

export function generateRequestId(): string {
  return `mob_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function gateway<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const res = await fetch(`${requireApiBase()}/gateway`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      action,
      version: "1.0",
      requestId: generateRequestId(),
      timestamp: new Date().toISOString(),
      payload,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status === "ERROR") {
    throw new Error(
      data?.error?.message ?? `Request failed (${res.status})`,
    );
  }
  return data.data as T;
}

export async function getMe(): Promise<{ user: SessionUser | null }> {
  if (!API_BASE) return { user: null };
  const res = await fetch(`${API_BASE}/auth/me`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) return { user: null };
  return res.json();
}

export async function logout(): Promise<void> {
  if (!API_BASE) return;
  await fetch(`${API_BASE}/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
}

export async function fetchPublicJobs(
  params: Record<string, string | number | boolean | undefined> = {},
): Promise<PublicJobsResponse> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== false) {
      search.set(key, String(value));
    }
  }
  const res = await fetch(`${requireApiBase()}/public/jobs?${search.toString()}`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err?.error?.message ?? err?.message ?? `Failed to load jobs (${res.status})`,
    );
  }
  return res.json();
}

export async function fetchPublicJob(slug: string): Promise<JobDetail> {
  const res = await fetch(`${requireApiBase()}/public/jobs/${encodeURIComponent(slug)}`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Job not found or no longer available");
  }
  return res.json();
}

export async function fetchPricing(audience?: "candidates" | "vendors"): Promise<{
  plans: PricingPlan[];
  billingConfig: { provider: string; razorpayKeyId: string | null };
}> {
  const query = audience ? `?audience=${audience}` : "";
  const res = await fetch(`${requireApiBase()}/public/pricing${query}`);
  if (!res.ok) {
    throw new Error("Failed to load pricing plans");
  }
  return res.json();
}

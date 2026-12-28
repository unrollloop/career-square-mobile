import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import * as Linking from "expo-linking";
import { useQueryClient } from "@tanstack/react-query";
import { API_BASE, SITE_URL, gateway, getMe, logout } from "./api";
import type { SessionUser } from "./types";

const MAGIC_TOKEN_RE = /^[a-f0-9]{32,128}$/i;
const ALLOWED_MAGIC_PATHS = new Set(["auth/magic", "career/v1/auth/magic"]);

function extractVerifiedMagicToken(url: string): string | null {
  try {
    const parsed = Linking.parse(url);
    const scheme = (parsed.scheme ?? "").toLowerCase();
    const rawPath = (parsed.path ?? "").replace(/^\/+|\/+$/g, "");
    const token =
      typeof parsed.queryParams?.token === "string"
        ? parsed.queryParams.token.trim()
        : "";

    if (!token || !MAGIC_TOKEN_RE.test(token)) {
      return null;
    }

    // Verified HTTPS App Link / Universal Link: enforce exact configured origin
    if (scheme === "https") {
      if (!SITE_URL) return null;
      const expectedHost = new URL(SITE_URL).hostname.toLowerCase();
      const incomingHost = (parsed.hostname ?? "").toLowerCase();
      if (incomingHost !== expectedHost) return null;
      if (!ALLOWED_MAGIC_PATHS.has(rawPath)) return null;
      return token;
    }

    // Custom app scheme: careersquare://auth/magic?token=<hex>
    if (scheme === "careersquare") {
      const normalized =
        parsed.hostname === "auth" && rawPath === "magic"
          ? "auth/magic"
          : rawPath;
      if (normalized !== "auth/magic") return null;
      return token;
    }

    return null;
  } catch {
    return null;
  }
}

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  isSigningOut: boolean;
  refresh: () => Promise<SessionUser | null>;
  setUser: (user: SessionUser | null) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isSigningOut: false,
  refresh: async () => null,
  setUser: () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const queryClient = useQueryClient();

  const refresh = useCallback(async () => {
    try {
      const { user: fetched } = await getMe();
      setUser(fetched);
      return fetched;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await logout();
    } catch {
      // Ignore network/expired session errors during sign-out
    } finally {
      setUser(null);
      queryClient.clear();
      setIsSigningOut(false);
    }
  }, [isSigningOut, queryClient]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Handle verified magic-link deep links strictly validated by host, path, and hex token format
  useEffect(() => {
    const consumeMagicLinkUrl = async (url: string | null) => {
      if (!url || !API_BASE) return;
      const token = extractVerifiedMagicToken(url);
      if (!token) return;
      try {
        await fetch(
          `${API_BASE}/auth/magic?token=${encodeURIComponent(token)}`,
          {
            method: "GET",
            credentials: "include",
            redirect: "manual",
          },
        );
        await refresh();
      } catch {
        // Never log raw magic-link URLs or tokens
      }
    };

    void Linking.getInitialURL().then(consumeMagicLinkUrl);
    const subscription = Linking.addEventListener("url", (event) => {
      void consumeMagicLinkUrl(event.url);
    });
    return () => subscription.remove();
  }, [refresh]);

  useEffect(() => {
    if (!user?.id) return;
    const heartbeat = () => {
      void gateway("auth.activity").catch(() => {});
    };
    heartbeat();
    const timer = setInterval(heartbeat, 60_000);
    return () => clearInterval(timer);
  }, [user?.id]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isSigningOut,
        refresh,
        setUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

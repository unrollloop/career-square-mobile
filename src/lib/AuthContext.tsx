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
import { API_BASE, gateway, getMe, logout } from "./api";
import type { SessionUser } from "./types";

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

  // Handle magic-link deep links: careersquare://auth/magic?token=...
  useEffect(() => {
    const consumeMagicLinkUrl = async (url: string | null) => {
      if (!url || !API_BASE) return;
      try {
        const parsed = Linking.parse(url);
        const path = (parsed.path ?? "").replace(/^\/+/, "");
        const token =
          typeof parsed.queryParams?.token === "string"
            ? parsed.queryParams.token
            : null;
        if (token && (path === "auth/magic" || parsed.hostname === "auth")) {
          await fetch(
            `${API_BASE}/auth/magic?token=${encodeURIComponent(token)}`,
            {
              method: "GET",
              credentials: "include",
              redirect: "manual",
            },
          );
          await refresh();
        }
      } catch {
        // Ignore malformed or unrelated deep links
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

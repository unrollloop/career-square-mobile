import { useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { ShieldCheck } from "lucide-react-native";
import { API_BASE } from "../lib/api";
import { useTheme } from "../theme/ThemeContext";

interface TurnstileFieldProps {
  onVerify: (token: string) => void;
  resetKey?: number;
}

interface TurnstileWindow {
  turnstile?: {
    render: (
      el: HTMLElement,
      opts: {
        sitekey: string;
        theme?: "light" | "dark" | "auto";
        callback: (token: string) => void;
        "expired-callback"?: () => void;
        "error-callback"?: () => void;
      },
    ) => string;
    remove?: (widgetId: string) => void;
  };
}

let scriptPromise: Promise<void> | null = null;

function ensureTurnstileScript(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  const win = window as unknown as TurnstileWindow;
  if (win.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Failed to load verification widget"));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export function TurnstileField({ onVerify, resetKey = 0 }: TurnstileFieldProps) {
  const { colors, isDark } = useTheme();
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<View | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/auth/turnstile-site-key`)
      .then((res) => res.json())
      .then((data: { siteKey?: string }) => {
        if (!active) return;
        const key = data?.siteKey?.trim() ?? "";
        setSiteKey(key);
        if (!key) {
          onVerify("dev-bypass");
        }
      })
      .catch(() => {
        if (!active) return;
        setSiteKey("");
        onVerify("dev-bypass");
      });

    return () => {
      active = false;
    };
  }, [onVerify]);

  useEffect(() => {
    if (Platform.OS !== "web" || !siteKey) return;
    let cancelled = false;
    onVerify("");
    setError(null);

    ensureTurnstileScript()
      .then(() => {
        if (cancelled) return;
        const win = window as unknown as TurnstileWindow;
        const el = containerRef.current as unknown as HTMLElement | null;
        if (!win.turnstile || !el) return;

        if (widgetIdRef.current && win.turnstile.remove) {
          try {
            win.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore cleanup errors
          }
          widgetIdRef.current = null;
        }
        el.innerHTML = "";
        widgetIdRef.current = win.turnstile.render(el, {
          sitekey: siteKey,
          theme: isDark ? "dark" : "light",
          callback: (token) => onVerify(token),
          "expired-callback": () => onVerify(""),
          "error-callback": () => {
            onVerify("");
            setError("Verification failed. Please retry.");
          },
        });
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });

    return () => {
      cancelled = true;
      const win = window as unknown as TurnstileWindow;
      if (widgetIdRef.current && win.turnstile?.remove) {
        try {
          win.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }
    };
  }, [isDark, onVerify, resetKey, siteKey]);

  if (!siteKey) return null;

  if (Platform.OS !== "web") {
    return (
      <View style={styles.nativeNote}>
        <ShieldCheck size={14} color={colors.textSecondary} />
        <Text style={[styles.noteText, { color: colors.textSecondary }]}>
          Bot protection requires the native WebView Turnstile module in a standalone build.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View ref={containerRef} style={styles.widgetBox} />
      {error ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    gap: 6,
    marginVertical: 2,
  },
  widgetBox: {
    minHeight: 65,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  nativeNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  noteText: {
    fontSize: 12,
    flex: 1,
  },
  error: {
    fontSize: 12,
    fontWeight: "500",
  },
});

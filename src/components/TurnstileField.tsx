import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { API_BASE, SITE_URL } from "../lib/api";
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

function buildNativeTurnstileHtml(siteKey: string, theme: "light" | "dark"): string {
  const safeKey = JSON.stringify(siteKey);
  const safeTheme = JSON.stringify(theme);
  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 70px;
        overflow: hidden;
      }
      #cf-turnstile {
        display: flex;
        align-items: center;
        justify-content: center;
      }
    </style>
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>
  </head>
  <body>
    <div id="cf-turnstile"></div>
    <script>
      function post(msg) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(msg));
        }
      }
      function mountWidget() {
        if (!window.turnstile) {
          setTimeout(mountWidget, 150);
          return;
        }
        try {
          window.turnstile.render("#cf-turnstile", {
            sitekey: ${safeKey},
            theme: ${safeTheme},
            callback: function(token) {
              post({ type: "token", token: token });
            },
            "expired-callback": function() {
              post({ type: "expired" });
            },
            "error-callback": function() {
              post({ type: "error", message: "Verification failed. Please retry." });
            }
          });
          post({ type: "ready" });
        } catch (e) {
          post({ type: "error", message: (e && e.message) || "Unable to start verification." });
        }
      }
      mountWidget();
    </script>
  </body>
</html>`;
}

export function TurnstileField({ onVerify, resetKey = 0 }: TurnstileFieldProps) {
  const { colors, isDark } = useTheme();
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [nativeReady, setNativeReady] = useState(false);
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

  // Web DOM renderer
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
            // ignore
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

  // Reset token when native widget remounts
  useEffect(() => {
    if (Platform.OS !== "web" && siteKey) {
      onVerify("");
      setError(null);
      setNativeReady(false);
    }
  }, [isDark, onVerify, resetKey, siteKey]);

  const nativeHtml = useMemo(
    () => (siteKey ? buildNativeTurnstileHtml(siteKey, isDark ? "dark" : "light") : ""),
    [isDark, siteKey],
  );

  const handleNativeMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type: string;
        token?: string;
        message?: string;
      };
      if (msg.type === "ready") {
        setNativeReady(true);
      } else if (msg.type === "token" && msg.token) {
        setError(null);
        onVerify(msg.token);
      } else if (msg.type === "expired") {
        onVerify("");
      } else if (msg.type === "error") {
        onVerify("");
        setError(msg.message ?? "Verification failed. Please retry.");
      }
    } catch {
      // ignore malformed messages
    }
  };

  if (!siteKey) return null;

  if (Platform.OS !== "web") {
    return (
      <View style={styles.wrap}>
        <View style={styles.nativeContainer}>
          {!nativeReady ? (
            <ActivityIndicator
              size="small"
              color={colors.accent}
              style={styles.loader}
            />
          ) : null}
          <WebView
            key={`${siteKey}-${isDark ? "dark" : "light"}-${resetKey}`}
            source={{
              html: nativeHtml,
              ...(SITE_URL ? { baseUrl: SITE_URL } : {}),
            }}
            originWhitelist={["*"]}
            javaScriptEnabled
            domStorageEnabled
            mixedContentMode="always"
            scrollEnabled={false}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            onMessage={handleNativeMessage}
            onError={() => {
              onVerify("");
              setError("Could not load verification widget. Check your connection.");
            }}
            style={styles.webview}
            containerStyle={styles.webviewContainer}
          />
        </View>
        {error ? (
          <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
        ) : null}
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
    width: "100%",
  },
  widgetBox: {
    minHeight: 65,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  nativeContainer: {
    width: "100%",
    height: 76,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  webviewContainer: {
    width: "100%",
    height: 76,
    backgroundColor: "transparent",
  },
  webview: {
    width: "100%",
    height: 76,
    backgroundColor: "transparent",
  },
  loader: {
    position: "absolute",
    zIndex: 1,
  },
  error: {
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
  },
});

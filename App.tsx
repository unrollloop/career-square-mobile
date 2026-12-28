import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "./src/theme/ThemeContext";
import { AuthProvider, useAuth } from "./src/lib/AuthContext";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { SplashScreen } from "./src/components/SplashScreen";
import { GlassDialogProvider } from "./src/components/GlassDialog";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
});

function AppShell() {
  const { isDark } = useTheme();
  const { loading } = useAuth();
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [splashMounted, setSplashMounted] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setMinDelayDone(true), 1600);
    return () => clearTimeout(timer);
  }, []);

  const showSplash = !minDelayDone || loading;

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <RootNavigator />
      {splashMounted ? (
        <SplashScreen
          visible={showSplash}
          onFinish={() => setSplashMounted(false)}
        />
      ) : null}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <GlassDialogProvider>
              <AppShell />
            </GlassDialogProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

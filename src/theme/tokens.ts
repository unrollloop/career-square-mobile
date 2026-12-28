export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  borderStrong: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  tabBar: string;
  overlay: string;
}

export const palette: { light: ThemeColors; dark: ThemeColors } = {
  light: {
    background: "#fafafa",
    surface: "#ffffff",
    surfaceElevated: "#ffffff",
    surfaceMuted: "#f4f4f5",
    textPrimary: "#18181b",
    textSecondary: "#52525b",
    textTertiary: "#a1a1aa",
    border: "#e4e4e7",
    borderStrong: "#d4d4d8",
    accent: "#2563eb",
    accentHover: "#1d4ed8",
    accentSoft: "#eff6ff",
    accentText: "#1d4ed8",
    success: "#16a34a",
    successSoft: "#f0fdf4",
    warning: "#ca8a04",
    warningSoft: "#fefce8",
    danger: "#dc2626",
    dangerSoft: "#fef2f2",
    info: "#0891b2",
    infoSoft: "#ecfeff",
    tabBar: "#ffffff",
    overlay: "rgba(9, 9, 11, 0.55)",
  },
  dark: {
    background: "#09090b",
    surface: "#18181b",
    surfaceElevated: "#27272a",
    surfaceMuted: "#1c1c1f",
    textPrimary: "#fafafa",
    textSecondary: "#a1a1aa",
    textTertiary: "#71717a",
    border: "#27272a",
    borderStrong: "#3f3f46",
    accent: "#3b82f6",
    accentHover: "#60a5fa",
    accentSoft: "rgba(59, 130, 246, 0.16)",
    accentText: "#93c5fd",
    success: "#22c55e",
    successSoft: "rgba(34, 197, 94, 0.14)",
    warning: "#eab308",
    warningSoft: "rgba(234, 179, 8, 0.14)",
    danger: "#ef4444",
    dangerSoft: "rgba(239, 68, 68, 0.14)",
    info: "#06b6d4",
    infoSoft: "rgba(6, 182, 212, 0.14)",
    tabBar: "#09090b",
    overlay: "rgba(0, 0, 0, 0.72)",
  },
};

export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
} as const;

export const typography = {
  h1: { fontSize: 24, fontWeight: "700" as const, lineHeight: 30, letterSpacing: -0.4 },
  h2: { fontSize: 20, fontWeight: "700" as const, lineHeight: 26, letterSpacing: -0.3 },
  h3: { fontSize: 17, fontWeight: "600" as const, lineHeight: 23, letterSpacing: -0.2 },
  title: { fontSize: 15, fontWeight: "600" as const, lineHeight: 21 },
  body: { fontSize: 14, fontWeight: "400" as const, lineHeight: 21 },
  bodyMedium: { fontSize: 14, fontWeight: "500" as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: "500" as const, lineHeight: 16 },
  micro: { fontSize: 11, fontWeight: "600" as const, lineHeight: 14 },
} as const;

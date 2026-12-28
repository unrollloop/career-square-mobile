# Career Square Mobile (React Native / Expo)

Cross-platform **iOS & Android** mobile app for **Career Square**, built with React Native + Expo SDK 52.
No backend URLs or secrets are hardcoded in this repository — configure them strictly via environment variables.

## Environment Variables

Copy `.env.example` to `.env`:

```bash
EXPO_PUBLIC_API_URL=https://api.example.com/career/v1
EXPO_PUBLIC_SITE_URL=https://app.example.com
```

## Quick Start

```bash
npm install --legacy-peer-deps

# Start Expo dev server
npx expo start

# Platform targets
npx expo start --android
npx expo start --ios
npx expo start --web
```

## Automated Builds (GitHub Actions Pre-Release)

The workflow at `.github/workflows/mobile-release.yml`:
1. Builds a release **Android APK** (`career-square-android.apk`).
2. Builds an unsigned **iOS Simulator app** (`career-square-ios-simulator.zip`).
3. Publishes both to a **GitHub Pre-Release** on tag push (`v*`) or manual `workflow_dispatch`.

### Required Repository Variable / Secret
Set in **Settings → Secrets and variables → Actions**:
- `EXPO_PUBLIC_API_URL` (required) — Backend API base URL ending in `/career/v1`.
- `EXPO_PUBLIC_SITE_URL` (optional) — Web origin for legal/dashboard links (defaults to the API origin if omitted).

## Design & Motion Architecture

- **Tokens & Themes** (`src/theme/tokens.ts`, `src/theme/ThemeContext.tsx`): Light, dark, and system themes stored in memory only (no non-auth local storage persisted).
- **Glassy Surfaces** (`src/components/GlassCard.tsx`, `src/components/GlassBackground.tsx`, `src/components/GlassTabBar.tsx`): Frosted `BlurView` cards with specular hairline borders and ambient drifting gradient orbs.
- **60fps Motion** (`src/components/MotionEntrance.tsx`, `src/components/SpringPressable.tsx`, `src/components/SplashScreen.tsx`): Animated logo splash screen, staggered spring entrances, and tactile press feedback on the native driver.

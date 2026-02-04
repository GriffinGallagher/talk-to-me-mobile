# Talk to Me Mobile — Skeleton

Expo + React Native skeleton. No backend or auth — ready for you to add screens and flows from your mockups.

## Run the app

1. **Terminal** (from repo root):
   ```text
   cd talk-to-me-mobile
   npm install
   npm start
   ```

2. **Open the app**
   - **Web:** In the terminal, press **w** to open in the browser.
   - **iOS (Expo Go):** Install Expo Go from the App Store, ensure phone and computer are on the same Wi‑Fi, then scan the QR code with your camera.
   - **Android (Expo Go):** Install Expo Go from the Play Store, then scan the QR code from inside Expo Go.

You should see a single screen: **Talk to Me** and “Skeleton app — ready for your mockups”.

## What’s included

- **Expo** (~54) with **Expo Router** (file-based routing)
- **React Native** with **Safe Area** and **Screens**
- **Single route:** `app/index.tsx` (home)
- **Design tokens:** `lib/theme.ts` (colors, spacing, typography) for use when building from mockups

## Next steps

- Add new screens under `app/` (e.g. `app/login.tsx`, `app/settings.tsx`). Expo Router will pick them up.
- Register new screens in `app/_layout.tsx` if you want custom headers or options.
- Use `lib/theme.ts` for consistent styling.
- When you add auth or APIs, add a `.env` (see `.env.example`) and install any needed packages (e.g. Supabase, AsyncStorage).

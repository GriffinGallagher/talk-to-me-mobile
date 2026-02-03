# Talk to Me (Mobile)

React Native (Expo) app — video-first rewrite of the Talk to Me web app.

## Setup

1. **Env**
   - Copy `.env.example` to `.env`.
   - Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (same values as the web app).

2. **Install**
   - `npm install` (already done if you cloned with deps).

3. **Run**
   - **Expo Go (no video)**: `npm start` then scan QR. Waiting room, countdown, and placeholder video screen work; real Daily video requires a dev build.
   - **Dev build (with Daily video)**: Daily React Native uses native code. Run `npx expo prebuild` then `npm run ios` or `npm run android` (or use EAS Build). See [Daily + Expo](https://help.daily.co/en/articles/4620485-can-i-use-daily-s-react-native-library-in-my-expo-project).

## Flow (video first)

1. **Home** (`/`) — “Go to Waiting Room”.
2. **Waiting Room** (`/waiting-room?queue=local`) — placeholder: tap “Start call” to go to countdown. Next: call `create-daily-room` / `join-video-call` and pass real `requestId`.
3. **Call Countdown** (`/call-countdown`) — 3, 2, 1 then navigate to video call.
4. **Video Call** (`/video-call`) — calls `create-daily-room` with `requestId`; placeholder UI. Next: join with Daily React Native SDK and render video.

## Structure

- `app/` — Expo Router screens: `index`, `waiting-room`, `call-countdown`, `video-call`.
- `lib/supabase/` — Supabase client (AsyncStorage) and types.

## Auth (minimal for video first)

To get a real room in the Video Call screen, you must be logged in (same Supabase auth as the web app). Next step: add a Login screen or dev-only sign-in so the app can get `user.id` for `create-daily-room` / `join-video-call`.

## Backend

Same Supabase project and edge functions as the web app (`create-daily-room`, `join-video-call`, etc.). No backend changes.

### Phone login / signup (SMS)

Login and signup use Edge Functions `twilio-send-code`, `twilio-verify-code`, and `phone-login`. If you see **"Server configuration error"** or **"Edge function returned a non-2xx status code"** when sending or verifying a code:

1. **Deploy the functions** (from the main project root):  
   `npx supabase functions deploy twilio-send-code twilio-verify-code phone-login`
2. **Set Twilio secrets** in [Supabase Dashboard](https://app.supabase.com) → your project → **Project Settings** → **Edge Functions** → **Secrets**:  
   `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` (from [Twilio Console](https://console.twilio.com)).

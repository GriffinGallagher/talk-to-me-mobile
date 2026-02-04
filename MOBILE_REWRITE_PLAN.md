# Talk-to-Me: Web → React Native Mobile Rewrite Plan

This doc outlines how to rewrite the current web app as an iOS/Android mobile app with React Native (Expo), and what to reuse vs rebuild.

---

## What You Have Today (Web)

- **Auth**: Supabase Auth (phone/Twilio), session in `localStorage`
- **Backend**: Supabase (DB, Storage, Edge Functions: `create-daily-room`, `join-video-call`, `verify-face`, Twilio, etc.)
- **Video**: Daily.co via `@daily-co/daily-js` + HTML `<video>` elements
- **Face verification**: Browser `getUserMedia` → canvas → `verify-face` edge function
- **UI**: React, Vite, react-router-dom, shadcn/Radix, Tailwind, TanStack Query, react-hook-form, zod
- **Screens**: SignUp, VerifyPhone, Login, ProfileSetup, MainMenu, Local/National/University Queue, WaitingRoom, CallCountdown, VideoCall, ViewLikes, Settings, DeleteAccount, Terms, Privacy

---

## Strategy: Reuse Backend + Logic, Rebuild UI

| Layer | Web | Mobile (React Native) | Reuse? |
|-------|-----|----------------------|--------|
| **Supabase** (URL, anon key, types, RPC) | Same | Same client + **AsyncStorage** for auth | ✅ Config + types + API calls |
| **Auth flow** (phone, session) | Same | Same; only storage impl changes | ✅ Logic |
| **Edge functions** | Same | Same (no change) | ✅ |
| **Business logic & hooks** | useAuth, useCallRequests, useBlockReport, etc. | Same logic; small RN tweaks (e.g. no `window`) | ✅ Most |
| **Data** (universityLogos, usCities) | Same | Same JSON/TS | ✅ |
| **Routing** | react-router-dom | React Navigation or **Expo Router** | ❌ New |
| **UI components** | shadcn/Radix, Tailwind | RN primitives + NativeWind or Tamagui/Paper | ❌ Rebuild |
| **Video** | Daily JS + `<video>` | **Daily React Native** (native SDK) | ❌ New impl |
| **Face verification** | getUserMedia + canvas | **expo-camera** (or react-native-vision-camera) → send frame to same `verify-face` | ❌ New impl |
| **Icons** | lucide-react | @expo/vectoricons or lucide-react-native | ❌ Swap |

---

## Recommended Setup: Expo + Shared Core

1. **Use Expo** (managed workflow to start)  
   - Single codebase for iOS + Android.  
   - EAS Build for store builds; optional OTA for JS updates.  
   - Easiest path for camera, permissions, and native modules.

2. **Optional but useful: shared package**  
   - Create a package (e.g. `packages/core` or `shared/`) used by both web and mobile.  
   - Move into it: Supabase client factory, `integrations/supabase/types.ts`, all API/hook logic that doesn’t depend on DOM (auth, call requests, block/report, queues, likes).  
   - Web app and RN app each have their own UI and routing but share this core.  
   - For a “rewrite only” you can skip this and copy-paste into the RN app; add the package later if you ever bring the web app back.

3. **Supabase on mobile**  
   - Same `createClient()` with **AsyncStorage** for `auth.storage` so sessions persist.  
   - Same env vars (e.g. `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`).  
   - Reuse `integrations/supabase/types.ts` (or the shared package types) so all RPC/table types stay in sync.

4. **Navigation**  
   - **Expo Router** (file-based) or **React Navigation** (stack/tab).  
   - Map current routes 1:1: `/login`, `/signup`, `/verify-phone`, `/profile-setup`, `/main-menu`, `/local-queue`, `/national-queue`, `/university-queue`, `/view-likes`, `/waiting-room`, `/call-countdown`, `/video-call`, `/settings`, `/settings/delete-account`, `/terms`, `/privacy`.

5. **UI and styling**  
   - **NativeWind** (Tailwind for RN) if you want to keep Tailwind mental model.  
   - Or **Tamagui** / **React Native Paper** for a full component set.  
   - Rebuild each screen with `View`, `Text`, `TextInput`, `ScrollView`, `Pressable`, etc.; no Radix/shadcn on RN.

6. **Video calls: Daily React Native**  
   - Use **@daily-co/daily-react-native** (or Daily’s official RN docs).  
   - Same backend: keep calling `create-daily-room` and `join-video-call`; only the client changes from Daily JS + `<video>` to Daily RN components.  
   - Room URLs and token flow stay the same.

7. **Face verification**  
   - Use **expo-camera** (or **react-native-vision-camera**) to get a frame.  
   - Encode (e.g. base64) and send to your existing **verify-face** edge function; no backend change.  
   - Reuse the same “compare to profile photo” logic on the server.

8. **Forms**  
   - **react-hook-form** + **zod** work in RN; reuse schemas and validation, rebuild inputs with RN components.

9. **State / server state**  
   - **TanStack Query** works in RN; reuse query keys and API calls where possible.

---

## What to Copy vs Rewrite (Concrete)

- **Copy (or move to shared):**  
  `integrations/supabase/types.ts`, `integrations/supabase/client.ts` (with AsyncStorage), all hooks under `hooks/` that don’t touch DOM (useAuth, useCallRequests, useBlockReport, useLikesCount, useOnlinePresence, useUniversityPresence, useMediaPermissions with RN permissions), `data/universityLogos.ts`, `data/usCities.ts`, Supabase calls from pages (invoke functions, from(), storage).

- **Rewrite:**  
  Every page component (use RN layout + navigation), all of `components/` (AuthGuard, FaceVerification, ProfileBrowser, etc.) as RN views, VideoCall screen using Daily RN, FaceVerification using expo-camera + same `verify-face` API, routing (Expo Router or React Navigation), and any code that uses `window`, `document`, or DOM (e.g. `window.Daily` → Daily RN API).

---

## Phased Rollout: Video First

Priority is getting a real video call working on device ASAP; auth and full flows follow.

### Phase 1: Scaffold + minimal auth for video

1. **Scaffold**  
   - `npx create-expo-app@latest talk-to-me-mobile --template tabs` (or blank), TypeScript, NativeWind optional.  
   - Add **@daily-co/daily-react-native** (and any native modules it needs; see Daily’s RN setup).

2. **Supabase + minimal auth**  
   - Supabase client with AsyncStorage (`@react-native-async-storage/async-storage`).  
   - Copy `integrations/supabase/types.ts` and client creation; use same env (`EXPO_PUBLIC_SUPABASE_*`).  
   - **Just enough auth** so the app can call `create-daily-room` and `join-video-call` with a real user: either your full Login (phone) flow or a **dev-only** path (e.g. magic link / test user) so you have a session and `user.id` for the edge functions.  
   - No need yet for SignUp, VerifyPhone, or AuthGuard beyond “redirect to login if no session.”

### Phase 2: Call flow (video first)

3. **WaitingRoom (mobile)**  
   - Rebuild WaitingRoom screen in RN: same logic as web (queue type, call request creation, polling or realtime for “matched” / room ready).  
   - Navigate to CallCountdown when backend says go.

4. **CallCountdown (mobile)**  
   - Rebuild CallCountdown in RN; same countdown and then navigate to VideoCall with `requestId` and `queue` (e.g. as route params or query).

5. **VideoCall with Daily React Native**  
   - New VideoCall screen using **Daily’s React Native SDK** (not Daily JS).  
   - Reuse backend flow: `create-daily-room` or `join-video-call` to get `room_url` (and token if you use token-based rooms).  
   - Join the room with Daily RN, render local/remote video with Daily’s RN components.  
   - Reuse same in-call logic where possible: timer from DB, like/report, leave/cleanup.  
   - **Success criterion**: two devices (or device + web) in the same room with working audio/video.

### Phase 3: Auth and entrypoints

6. **Auth (full)**  
   - SignUp, VerifyPhone, Login screens; AuthGuard; redirect unauthenticated users to login.

7. **Profile & queues**  
   - ProfileSetup, MainMenu, Local/National/University Queue, profile browser; reuse queue/call-request logic so users can actually enter the waiting room from the app.

### Phase 4: Rest

8. **Face verification**  
   - FaceVerification with expo-camera (or react-native-vision-camera) → same `verify-face` edge function.

9. **Rest**  
   - ViewLikes, Settings, DeleteAccount, Terms, Privacy.

---

### Video-first checklist (Phases 1–2)

- [ ] Expo app created; Daily React Native installed and linked.
- [ ] Supabase client in app with AsyncStorage; env vars set.
- [ ] Minimal auth: can get a session and `user.id` (real login or dev bypass).
- [ ] WaitingRoom screen: create/join call request, wait for match, navigate to CallCountdown.
- [ ] CallCountdown screen: countdown then navigate to VideoCall with requestId/queue.
- [ ] VideoCall screen: call `create-daily-room` / `join-video-call`, join with Daily RN, show local + remote video, mute/leave/timer (and like/report if desired).
- [ ] Test: two clients in same room with working audio/video.

---

## Env and Keys

- In Expo use `EXPO_PUBLIC_*` for Supabase URL and anon key (and any other client-side vars).  
- Twilio/Daily secrets stay in Supabase Edge Functions or EAS Secrets; never ship them in the app.

---

## Summary

- **Backend**: No change; reuse Supabase and all edge functions.  
- **Reuse**: Supabase client (with AsyncStorage), types, API calls, hooks, form schemas, and data files.  
- **Rebuild**: All screens and components in React Native, routing, video (Daily RN), and face verification (expo-camera → same `verify-face`).  
- **Tooling**: Expo + Expo Router (or React Navigation) + NativeWind or a component library.  
- **Order**: Video first — scaffold + minimal auth → WaitingRoom → CallCountdown → VideoCall (Daily RN) → then full auth, queues, face verification, rest.  
- A shared `core` package is optional for the first version but makes it easier to keep web and mobile in sync if you add a web app again later.

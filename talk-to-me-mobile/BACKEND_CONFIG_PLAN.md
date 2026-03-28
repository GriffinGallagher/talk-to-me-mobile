# Backend configuration plan: Talk-to-Me Mobile

This document is the **plan for configuring the backend** so the mobile app can work end-to-end. It covers Supabase, Daily, and AWS Rekognition, plus a clear order of operations and checklists. Use it as the single source of truth before implementing.

---

## Current state

- **Mobile frontend**: Screens are built for entry → how it works → email entry → email verification → account creation → picture → face verification → browse profiles (and downstream). Most screens are **UI-only**: they don’t call Supabase or Edge Functions yet.
- **Mobile flow today**: Entry → 8 (how it works) → 1-1 email entry → 2-1 email verification → 3 account creation → 4 picture → 5 face verification → 10 browse profiles. No phone number entry or SMS code verification.
- **Web app**: Uses the same Supabase project. **Phone-based auth (number entry + SMS code verification) has been removed from the backend**; email-based signup/login is not yet implemented in the backend.
- **Backend**: Supabase project `dqftmlgdlrkqvzcxgibu`; Edge Functions and migrations are in the repo. Auth backend is **email-based (to be implemented)**; dev-create-user is available for development. Remaining: **configure** (secrets, deploy, DB, storage) and **wire the mobile app** (and/or implement email auth Edge Functions).

---

## Phase 0: Pre-flight (do this first)

Before changing secrets or deploying, confirm the project and codebase are ready.

1. **Supabase link**  
   From repo root, ensure the project is linked:
   ```bash
   npx supabase status
   ```
   If not linked: `npx supabase link --project-ref dqftmlgdlrkqvzcxgibu` (or your project ref).

2. **Migrations**  
   List applied vs pending (optional):
   ```bash
   npx supabase db diff
   ```
   Plan: apply all migrations with `npx supabase db push` in Phase 1.

3. **Edge Functions in repo**  
   From `supabase/functions/`: `dev-create-user`, `verify-face`, `create-daily-room`, `join-video-call`, `get-blocked-users`, `delete-auth-user`, `test-daily-room`. (Phone number entry and SMS code verification functions have been removed.)

4. **Mobile .env**  
   In `talk-to-me-mobile/.env` you need at least:
   - `EXPO_PUBLIC_SUPABASE_URL` = Supabase project URL  
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` = anon (publishable) key  
   Optional dev: `EXPO_PUBLIC_SKIP_PHONE_VERIFICATION=true` to bypass SMS when using `dev-create-user`.

5. **Flow decision (mobile)**  
   Auth is **email-first**. Add backend for email (e.g. email verification + new Edge Function for signup/login by email), then wire 1-1 and 2-1 to it.

---

## 1. Supabase

### 1.1 Project and connection

- **Project**: Same as web (`dqftmlgdlrkqvzcxgibu`). No new project needed.
- **Mobile env** (e.g. `talk-to-me-mobile/.env`):
  - `EXPO_PUBLIC_SUPABASE_URL` = your Supabase project URL.
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY` = anon (publishable) key.
  - Optional dev: `EXPO_PUBLIC_SKIP_PHONE_VERIFICATION=true` to skip SMS (same idea as web’s `VITE_SKIP_PHONE_VERIFICATION`).

### 1.2 Database

- **Migrations**: Ensure all migrations in `supabase/migrations/` are applied to the linked project (`npx supabase db push` from repo root).
- **Tables the app depends on**: `profiles`, `profile_photos`, `call_requests`, `video_calls`, `likes`, `blocks`, `reports`, `universities`, and any views (e.g. `browsable_profiles`).
- **Check**: In Supabase Dashboard → Table Editor / SQL Editor, confirm these exist.

### 1.3 Storage

- **Bucket**: `profile-photos` must exist with RLS so that:
  - Authenticated users can upload/update/delete their own objects.
  - Policies allow reading photos as used by the app (e.g. for profile cards, verify-face download).
- **Mobile**: After signup and profile creation, the app will upload images to this bucket and insert rows into `profile_photos`.

### 1.4 Types (optional but recommended)

- **Option A**: Generate TypeScript types from the same DB into the mobile app, e.g.  
  `npx supabase gen types typescript --linked > talk-to-me-mobile/lib/supabase/types.ts` (from repo root).
- **Option B**: Copy or share the web app’s `src/integrations/supabase/types.ts` into e.g. `talk-to-me-mobile/lib/supabase/types.ts` so mobile and web stay in sync.

### 1.5 Summary checklist (Supabase)

- [ ] Mobile `.env` has `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- [ ] All migrations applied (`npx supabase db push`).
- [ ] `profile-photos` bucket exists and RLS is correct.
- [ ] Types available to mobile (generated or shared).

---

## 2. Daily (video calls)

### 2.1 Daily account and API key

- **Daily.co**: Sign up at [daily.co](https://www.daily.co/) and create an API key (Dashboard → Developers → API keys).
- **Supabase secret**: In Project Settings → Edge Functions → Secrets, add:
  - `DAILY_API_KEY` = your Daily API key.

### 2.2 Deploy Daily Edge Functions

From repo root:

```bash
npx supabase functions deploy create-daily-room
npx supabase functions deploy join-video-call
```

### 2.3 What the functions do (for reference)

- **create-daily-room**: Called with authenticated user; body `{ callRequestId, participant1, participant2, queueType }`. Creates or reuses a Daily room, writes/reads `video_calls` row, returns `{ roomName, roomUrl, videoCallId }`.
- **join-video-call**: Called with authenticated user; body `{ videoCallId }`. Marks participant as joined, activates call when both joined, returns `{ success, status, bothJoined, callStartedAt, callDurationSeconds }`.

### 2.4 Mobile usage (for when you implement)

- **No Daily API key in the app.** The app only calls your Edge Functions with the user’s JWT.
- **Flow**: When a call is ready (e.g. from WaitingRoom / match), call `create-daily-room` to get `roomUrl` (and `videoCallId`). Then call `join-video-call` with `videoCallId`. Use **Daily React Native SDK** (e.g. `@daily-co/daily-react-native`) to join `roomUrl` and render local/remote video.

### 2.5 Summary checklist (Daily)

- [ ] Daily.co API key created.
- [ ] Supabase secret `DAILY_API_KEY` set.
- [ ] `create-daily-room` and `join-video-call` deployed.

---

## 3. AWS Rekognition (face verification)

### 3.1 AWS IAM and Rekognition

- **IAM user**: Create an IAM user (e.g. `supabase-rekognition`) with programmatic access.
- **Policy**: Create a policy that allows:
  - `rekognition:DetectFaces`
  - `rekognition:CompareFaces`  
  on the resources you use (e.g. `*` or your account/region). Attach to the IAM user.
- **Credentials**: Create access key; note **Access Key ID** and **Secret Access Key**.

### 3.2 Supabase Edge Function secrets

In Project Settings → Edge Functions → Secrets:

| Secret                 | Value                |
|------------------------|----------------------|
| `AWS_ACCESS_KEY_ID`    | IAM access key ID    |
| `AWS_SECRET_ACCESS_KEY`| IAM secret key       |
| `AWS_REGION`           | e.g. `us-east-1`     |

(Without these, `verify-face` returns 503 so you can develop the UI first.)

### 3.3 Deploy verify-face

```bash
npx supabase functions deploy verify-face
```

### 3.4 Mobile usage (for when you implement)

- **Flow**: User has at least one profile photo. From the face verification screen, capture a selfie (e.g. with `expo-camera` or `react-native-vision-camera`), encode as base64, then:
  - `supabase.functions.invoke('verify-face', { body: { imageBase64 } })` with the user’s session (Bearer token).
- **Response**: 200 with `{ verified: true }` on success; 400 with `{ error }` for no face / no match; 503 if AWS is not configured.

### 3.5 Summary checklist (Rekognition)

- [ ] IAM user and policy (DetectFaces, CompareFaces) created.
- [ ] Supabase secrets: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`.
- [ ] `verify-face` deployed.

---

## 4. Auth and profile flow (backend alignment)

Email-based signup/login backend is **to be implemented**. Mobile flow: email entry (1-1) → email verification (2-1) → account creation (3) → picture (4) → face verification (5) → browse profiles (10).

### 4.1 Signup and login (to be implemented)

- **Web**: SignUp collects phone, firstName, age, **password** → VerifyPhone → `twilio-verify-code` → `complete-signup(phoneNumber, password, firstName, age)`.
- **Mobile**: Account creation (3) collects firstName, gender, lookingFor, birthday, age range—but **no password** yet. You need either:
  - **Option A**: Add a password (or “create PIN”) step on mobile, then call `complete-signup` with the same contract (phoneNumber, password, firstName, age). Then PATCH `profiles` (and optionally `profile_photos`) for gender, sexual_orientation, city, university_id, age_preference_min/max, etc., and upload photos.
  - **Option B**: Extend `complete-signup` to accept optional fields (gender, sexual_orientation, age_preference_min, age_preference_max, city, university_id) and, if you want passwordless, a generated server-side password (not exposed to client). Then mobile can send everything in one signup call and optionally upload photos after.

### 4.2 Summary checklist (auth/profile)

- **Mobile**: After code verification you currently navigate to either “main menu” (login) or “account creation” (signup) based on `mode`. Backend support:
  - **Login**: `get_user_id_by_phone(phone)` → if exists, send code → verify code → `phone-login(phoneNumber)` → `setSession(token)`.
  - **Signup**: If `get_user_id_by_phone(phone)` returns null (or you decide “signup” from entry), send code → verify code → `complete-signup(...)` then set session from returned token.
- **Number entry**: On “Continue” from number entry, you must call either:
  - `get_user_id_by_phone(phone)` to decide signup vs login and then `twilio-send-code`, or  
  - Always `twilio-send-code` and decide signup vs login after code is verified (e.g. try `phone-login`; if “not found”, then show account-creation and call `complete-signup`). The current web flow uses “check phone first” for login and “store signup data then verify” for signup.


- **complete-signup** creates the auth user and a **profile** row (at least first_name, age, phone_number, phone_verified, email_verified). It does **not** upload photos or set gender/city/university.
- **Mobile**: After `complete-signup` and `setSession`:
  - **Profile**: Either extend `complete-signup` to accept extra fields or PATCH `profiles` from mobile (gender, sexual_orientation, city, university_id, age_preference_min/max, profile_setup_complete, etc.).
  - **Photos**: Upload files to `profile-photos` bucket, then INSERT into `profile_photos` (user_id, storage_path, display_order). Do this before relying on face verification (verify-face uses the first profile photo).


- [ ] Implement or wire email verification and signup (Edge Function or Supabase Auth).
- [ ] Account creation screen: send profile data to backend or PATCH `profiles` after signup.
- [ ] Picture entry: after auth and profile exist, upload to storage and insert `profile_photos`.

---

## 5. Other Edge Functions (deploy and use as needed)

These are already implemented; deploy and set secrets as above, then call from mobile when you build those flows:

| Function            | Purpose                    | When to use from mobile                          |
|--------------------|----------------------------|--------------------------------------------------|
| `dev-create-user`  | Dev signup without OTP      | Optional; when EXPO_PUBLIC_SKIP_PHONE_VERIFICATION=true |
| `get-blocked-users`| List blocked users         | Settings / block list                           |
| `delete-auth-user` | Delete account             | Settings → Delete account                       |

Deploy all (from repo root):

```bash
npx supabase functions deploy
```

Then ensure Daily and AWS secrets are set as above.

---

## 6. Suggested order of implementation

1. **Phase 0**: Pre-flight (link project, list migrations/functions, set mobile .env).
2. **Supabase (Phase 1)**: Env, migrations, storage, types.
3. **Auth**: Implement email verification and signup (Edge Function(s) or Supabase Auth); wire mobile email entry, verification, and account creation.
4. **Rekognition (Phase 3)**: AWS secrets, deploy `verify-face`. Wire face verification screen (camera → base64 → invoke).
5. **Daily (Phase 4)**: Secret, deploy create/join. When building WaitingRoom / VideoCall on mobile, call create-daily-room and join-video-call, then use Daily React Native SDK with the returned room URL.

---

## 7. Quick reference: Edge Function contracts

| Function             | Body (main fields)                          | Returns / notes                                  |
|----------------------|--------------------------------------------|--------------------------------------------------|
| verify-face          | `{ imageBase64 }` (auth: Bearer)           | `{ verified }` or 400/503                        |
| create-daily-room    | `{ callRequestId, participant1, participant2, queueType }` (auth) | `{ success, roomName, roomUrl, videoCallId }` |
| join-video-call      | `{ videoCallId }` (auth)                    | `{ success, status, bothJoined, callStartedAt, callDurationSeconds }` |

---

## 8. One-page configuration checklist

Use this as a quick run-through. Details are in the sections above.

| Phase | Task | Done |
|-------|------|------|
| **0** | Run `npx supabase status` from repo root; link project if needed | [ ] |
| **1** | Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `talk-to-me-mobile/.env` | [ ] |
| **1** | Run `npx supabase db push` from repo root | [ ] |
| **1** | In Dashboard: Storage → create/confirm `profile-photos` bucket and RLS | [ ] |
| **1** | Add DB types to mobile (generate or copy from web) | [ ] |
| **2** | Implement and deploy email auth (verification + signup); wire mobile email/code screens | [ ] |
| **3** | AWS: IAM user + Rekognition policy; set `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | [ ] |
| **3** | Deploy: `npx supabase functions deploy verify-face` | [ ] |
| **4** | Daily: Create API key; set `DAILY_API_KEY` in Secrets | [ ] |
| **4** | Deploy: `npx supabase functions deploy create-daily-room join-video-call` | [ ] |
| **5** | Wire mobile: profile + photos after signup; face verification; video calls | [ ] |

Optional: deploy all functions at once with `npx supabase functions deploy` (then confirm AWS and Daily secrets are set).

---

*Document: plan only; implementation steps to be done in a later phase.*

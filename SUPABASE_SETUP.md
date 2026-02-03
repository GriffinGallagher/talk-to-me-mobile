# Supabase Local Setup Guide

This guide will help you set up Supabase CLI on your local PC so you can manage your Supabase project from Cursor.

## Prerequisites

Your project already has:
- ✅ Supabase credentials in `.env` file
- ✅ Supabase CLI in devDependencies
- ✅ Supabase project ID: `dqftmlgdlrkqvzcxgibu`

## Step 1: Get Your Supabase Access Token

1. Go to [Supabase Dashboard](https://app.supabase.com/)
2. Sign in with your account
3. Click on your profile icon (top right)
4. Go to **Account Settings** → **Access Tokens**
5. Click **Generate New Token**
6. Give it a name (e.g., "Local Development")
7. Copy the token (you'll only see it once!)

## Step 2: Login to Supabase CLI

Open PowerShell or Terminal in your project directory and run:

```powershell
cd c:\Users\griff\OneDrive\Apps-Coding\talk-to-me
npx supabase login --token YOUR_ACCESS_TOKEN_HERE
```

Replace `YOUR_ACCESS_TOKEN_HERE` with the token you copied in Step 1.

## Step 3: Link Your Project

Link your local project to your Supabase project:

```powershell
npx supabase link --project-ref dqftmlgdlrkqvzcxgibu
```

This will connect your local `supabase/` folder to your remote Supabase project.

## Step 4: Pull Database Schema and Types

Pull the latest database schema and generate TypeScript types:

```powershell
# Pull the database schema
npx supabase db pull

# Generate TypeScript types
npx supabase gen types typescript --linked > src/integrations/supabase/types.ts
```

## Step 5: Verify Setup

Test that everything is working:

```powershell
# Check Supabase status
npx supabase status

# List your projects
npx supabase projects list
```

## Useful Commands

### Database Management
- `npx supabase db pull` - Pull latest schema changes
- `npx supabase db push` - Push local migrations to remote
- `npx supabase db diff` - See differences between local and remote

### Type Generation
- `npx supabase gen types typescript --linked > src/integrations/supabase/types.ts` - Generate types

### Functions
- `npx supabase functions serve` - Run functions locally
- `npx supabase functions deploy <function-name>` - Deploy a function

### Migrations
- `npx supabase migration new <name>` - Create a new migration
- `npx supabase migration list` - List all migrations

## Your Current Setup

- **Project ID**: `dqftmlgdlrkqvzcxgibu`
- **Project URL**: `https://dqftmlgdlrkqvzcxgibu.supabase.co`
- **Environment Variables**: Already configured in `.env`

## Connect Database Tables to the Frontend

The frontend **is** connected to your Supabase project: it uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from `.env`, and every `supabase.from("...")` call goes to that project’s database. If the **tables don’t exist** in that project yet, queries will fail (e.g. “relation does not exist” or empty/errors).

### Tables the app uses

| Table / storage      | Used for |
|---------------------|----------|
| `profiles`          | User profile (name, age, phone, city, etc.) |
| `profile_photos`    | Profile photo records (links to storage) |
| `call_requests`     | Call requests between users |
| `video_calls`       | Video call sessions |
| `likes`             | Likes between users |
| `blocks`            | Blocked users |
| `reports`           | User reports |
| Storage bucket `profile-photos` | Actual image files |

These are created by the migration files in `supabase/migrations/`.

### Create the tables in your project (one-time)

1. **Link the project** (if you haven’t):
   ```powershell
   npx supabase login
   npx supabase link --project-ref dqftmlgdlrkqvzcxgibu
   ```

2. **Push migrations** (creates/updates tables in the linked project):
   ```powershell
   npx supabase db push
   ```

3. **Confirm in the Dashboard**  
   [Supabase Dashboard](https://app.supabase.com) → your project → **Table Editor**. You should see `profiles`, `profile_photos`, `call_requests`, `video_calls`, `likes`, `blocks`, `reports`.  
   Also check **Storage**: there should be a bucket named `profile-photos` (create it manually if it’s missing).

### Quick check: do the tables exist?

In the Dashboard → **SQL Editor**, run:

```sql
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```

You should see the tables above. If the list is empty or missing any of them, run `npx supabase db push` (after linking).

## Deploy Edge Functions (Required for sign-in / sign-up)

Sign-in and sign-up use Supabase **Edge Functions** (e.g. `check-phone-exists`, `twilio-send-code`, `phone-login`). If you see **"Failed to send a request to the edge function"**, the functions are not deployed to your project yet.

1. **Link the project** (if you haven’t):
   ```powershell
   npx supabase login
   npx supabase link --project-ref dqftmlgdlrkqvzcxgibu
   ```

2. **Deploy all functions**:
   ```powershell
   npx supabase functions deploy twilio-send-code
   npx supabase functions deploy twilio-verify-code
   npx supabase functions deploy phone-login
   npx supabase functions deploy complete-signup
   npx supabase functions deploy dev-create-user
   npx supabase functions deploy verify-face
   npx supabase functions deploy get-blocked-users
   npx supabase functions deploy delete-auth-user
   npx supabase functions deploy create-daily-room
   npx supabase functions deploy join-video-call
   ```
   Or deploy everything at once:
   ```powershell
   npx supabase functions deploy
   ```
   (Face verification also needs AWS secrets; see **Face Verification (AWS Rekognition)** below.)

3. **Set Twilio secrets** (needed for sending/verifying SMS codes):
   - In [Supabase Dashboard](https://app.supabase.com) → your project → **Project Settings** → **Edge Functions** → **Secrets**
   - Add: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` (from your [Twilio Console](https://console.twilio.com))

4. **Verify**: In the Dashboard under **Edge Functions**, you should see the deployed functions listed.

### JWT verification (all Edge Functions)

JWT verification is **enabled for all functions** in `supabase/config.toml` (default `verify_jwt = true`). The gateway validates that every request has a valid Supabase JWT (anon or user).

- **Public auth flows** (called before login: `twilio-send-code`, `twilio-verify-code`, `phone-login`, `complete-signup`, `dev-create-user`) are called with the **anon key** when the user is not logged in. The app uses `supabase.functions.invoke()`, which sends the anon key automatically.
- **Protected functions** (`get-blocked-users`, `delete-auth-user`, `verify-face`, `create-daily-room`, `join-video-call`) verify in-code that the JWT is a **user session** (role `authenticated`), not the anon key. They use the shared `_shared/auth.ts` helper or equivalent `getUser`/`getClaims` checks.

**App requirement**: Always call Edge Functions via the Supabase client (e.g. `supabase.functions.invoke("function-name", { body: {...} })`) so the correct JWT (anon when logged out, user session when logged in) is sent in the `Authorization` header.

## Face Verification (AWS Rekognition)

Face verification compares a live selfie to the user's profile photo using AWS Rekognition. The `verify-face` Edge Function uses the Rekognition API; if `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` are **not** set in Supabase, the function returns 503 ("Face verification is not configured")—so you can develop the UI without real verification. To **enable real verification**, follow the steps below.

### 1. Create IAM user and credentials (AWS Console)

1. Go to [IAM → Users](https://console.aws.amazon.com/iam/home#/users) → **Create user**.
2. User name: e.g. `supabase-rekognition`. **Access key - Programmatic access**.
3. **Attach policies directly** → **Create policy** (opens new tab):
   - Service: **Rekognition**
   - Actions: **DetectFaces** and **CompareFaces** (both under Read). The function uses DetectFaces to give clear errors when no face is found in the profile photo or selfie, and CompareFaces to verify the match.
   - Resources: **All resources** (or restrict to your account/region if you prefer).
   - Policy name: e.g. `RekognitionFaceVerification`, then **Create policy**.
4. Back on the user tab, refresh and attach `RekognitionFaceVerification`.
5. Create user, then **Create access key** (or use an existing key). Copy **Access key ID** and **Secret access key**; you won’t see the secret again.

### 2. Set Supabase Edge Function secrets

In [Supabase Dashboard](https://app.supabase.com) → your project → **Project Settings** → **Edge Functions** → **Secrets**, add:

| Secret | Value |
|--------|--------|
| `AWS_ACCESS_KEY_ID` | Your IAM access key ID |
| `AWS_SECRET_ACCESS_KEY` | Your IAM secret access key |
| `AWS_REGION` | e.g. `us-east-1` (optional; defaults to us-east-1) |

Or via CLI (after `npx supabase link`):

```powershell
npx supabase secrets set AWS_ACCESS_KEY_ID=your_access_key_here
npx supabase secrets set AWS_SECRET_ACCESS_KEY=your_secret_key_here
npx supabase secrets set AWS_REGION=us-east-1
```

### 3. Deploy the verify-face function

```powershell
npx supabase functions deploy verify-face
```

### 4. Verify

Users must have at least one profile photo. The app calls the `verify-face` function with a base64 selfie; the function fetches their primary profile photo from Supabase storage and uses Rekognition **DetectFaces** (to ensure both images contain a face) and **CompareFaces**. If similarity ≥ 85%, `profiles.face_verified` and `face_verified_at` are updated. After setting the AWS secrets and redeploying `verify-face`, run through Face Verification in the app (Settings → Face verification) to confirm it works.

## Troubleshooting

If you encounter issues:

1. **"Failed to send a request to the edge function"**: Deploy Edge Functions (see **Deploy Edge Functions** above) and ensure the project is linked.
2. **"Project not found"**: Make sure you're logged in with the correct account that owns the project
3. **"Access denied"**: Verify your access token has the correct permissions
4. **Type generation fails**: Make sure you've linked the project first (`npx supabase link`)
5. **"Face verification is not configured"** (503 from verify-face): Set `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` in Supabase Edge Function secrets (see **Face Verification (AWS Rekognition)** above), then redeploy: `npx supabase functions deploy verify-face`

## Next Steps

After completing these steps, you'll be able to:
- ✅ Manage your database schema locally
- ✅ Generate TypeScript types automatically
- ✅ Deploy and test Supabase functions locally
- ✅ Create and apply migrations
- ✅ Sync your local changes with your Supabase project

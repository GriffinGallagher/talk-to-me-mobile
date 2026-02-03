# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

### Skip phone verification (dev only)

To work on the app without Twilio/SMS verification, add to your `.env`:

```sh
VITE_SKIP_PHONE_VERIFICATION=true
```

Then deploy the dev-only edge function (bypasses signup rate limit). From the project root:

```sh
# Option A: if Supabase CLI is installed globally
supabase functions deploy dev-create-user

# Option B: no global install (Windows-friendly)
npx supabase functions deploy dev-create-user
```

If you haven’t linked the project yet, run `npx supabase link` (or `supabase link`) and follow the prompts.

- **Sign up**: Fill the form → you’ll go straight to “Create account (dev)” and can create the account without a code (no “too many sign up attempts”).
- **Log in**: Use the “Dev: skip verification” box with the same phone number and password.

Remove this variable (or set it to `false`) before production.

### Demo for friends (share local dev over the internet)

Your app runs on **port 8080** locally. To let friends on a different WiFi (or network) open it and get on a call with you, expose that port with a tunnel. Two options:

**Option A: ngrok (recommended – stable, HTTPS)**

1. Sign up at [ngrok.com](https://ngrok.com) and get your authtoken.
2. Install ngrok (e.g. `winget install ngrok.ngrok` on Windows, or download from ngrok.com).
3. Configure once: `ngrok config add-authtoken YOUR_TOKEN`.
4. With `npm run dev` already running, in a second terminal run:
   ```sh
   ngrok http 8080
   ```
5. Copy the **HTTPS** URL ngrok shows (e.g. `https://abc123.ngrok-free.app`) and share it with friends. They open that URL in a browser; you stay on `http://localhost:8080` (or the same ngrok URL). Video calls (Daily) work across different networks.

**Option B: localtunnel (no signup)**

With `npm run dev` running, in another terminal:

```sh
npx localtunnel --port 8080
```

Use the URL it prints (e.g. `https://something.loca.lt`). If the page asks for your IP, enter it and continue. Simpler but can be less stable than ngrok.

**Supabase Auth (if needed)**  
If you use Supabase redirect URLs (e.g. email magic links), add your tunnel URL in the [Supabase Dashboard](https://supabase.com/dashboard) → your project → **Authentication** → **URL Configuration** → **Redirect URLs** (e.g. `https://abc123.ngrok-free.app/**`). Phone + password login usually works without this.

### Video calls (Daily.co)

Local queue and national queue use [Daily.co](https://daily.co) for 1:1 video. The `create-daily-room` edge function needs a **Daily API key**.

1. Get an API key from [Daily Dashboard](https://dashboard.daily.co/) → Developers → API keys.
2. Set it as a secret for your Supabase project:
   - **Dashboard**: Project Settings → Edge Functions → Secrets → add `DAILY_API_KEY`.
   - **CLI**: `npx supabase secrets set DAILY_API_KEY=your_key_here` (after `npx supabase link`).
3. Redeploy the function: `npx supabase functions deploy create-daily-room`.

If the call screen shows “Daily API key not configured” or “Failed to create video room”, the secret isn’t set or the function wasn’t redeployed. You can test the key by invoking the `test-daily-room` function (Dashboard → Edge Functions → test-daily-room → Invoke).

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)

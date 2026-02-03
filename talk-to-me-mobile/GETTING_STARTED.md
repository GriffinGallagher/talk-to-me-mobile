# Step-by-step: Run the mobile app

Follow these steps in order. You only need a computer and (optional) a phone.

---

## Step 1: Make sure the mobile app has its own .env file

The **web** app has a `.env` file in the `talk-to-me` folder.  
The **mobile** app needs its **own** `.env` file inside the `talk-to-me-mobile` folder.

1. Open your project in File Explorer (or Finder on Mac).
2. Go into the **talk-to-me-mobile** folder (same level as `src`, `supabase`, etc.).
3. Check if a file named **`.env`** exists there (no .example — just `.env`).

**If .env does NOT exist in talk-to-me-mobile:**

1. Copy the file **`.env.example`** that’s inside `talk-to-me-mobile`.
2. Paste it in the same folder (`talk-to-me-mobile`).
3. Rename the copy from **`.env.example`** to **`.env`**.
4. Open **`.env`** in a text editor (e.g. Notepad).
5. Replace the placeholder values with your real values:
   - **EXPO_PUBLIC_SUPABASE_URL** — use the **same** URL as in your web app’s `.env` (the one that starts with `https://...supabase.co`).
   - **EXPO_PUBLIC_SUPABASE_ANON_KEY** — use the **same** long key as in your web app’s `.env` (the one called `VITE_SUPABASE_PUBLISHABLE_KEY`).
6. Save the file.

**If .env already exists in talk-to-me-mobile:**  
Just double-check that those two lines have your real Supabase URL and key (same as the web app). Save if you changed anything.

---

## Step 2: Open a terminal in the mobile app folder

1. In Cursor (or VS Code), open the **Terminal** menu and click **New Terminal** (or press **Ctrl+`** on Windows, **Cmd+`** on Mac).
2. In the terminal, type this and press **Enter**:

   ```text
   cd talk-to-me-mobile
   ```

   That moves you into the mobile app folder. You should see the path in the terminal end with `talk-to-me-mobile`.

---

## Step 3: Start the app

1. In the same terminal, type:

   ```text
   npm start
   ```

2. Press **Enter**.
3. Wait until you see a **QR code** and some text that says something like “Metro waiting on…” and “Press w to run in web”. That means the app is running.

---

## Step 4: Open the app (choose one)

**Option A — In your web browser (easiest)**

1. In the same terminal where the app is running, press the **w** key once.
2. A browser tab should open with the app (might take a few seconds).
3. You should see a screen that says **“Talk to Me”** and a button **“Go to Waiting Room”**.

**Option B — On your phone (Expo Go)**

1. On your phone, install **Expo Go** from the App Store (iPhone) or Play Store (Android).
2. Make sure your phone and computer are on the **same Wi‑Fi**.
3. In the terminal, when you see the QR code:
   - **iPhone:** Open the Camera app and point it at the QR code; tap the banner that appears.
   - **Android:** Open the Expo Go app and tap “Scan QR code”, then scan the QR code in the terminal.
4. The app should open on your phone. You should see **“Talk to Me”** and **“Go to Waiting Room”**.

---

## Step 5: Try the flow

1. Tap **“Go to Waiting Room”**.
2. You should see **“Waiting Room”** and a button **“Start call (→ Countdown)”**. Tap it.
3. You should see a **3, 2, 1** countdown, then the **Video Call** screen (for now it’s a placeholder: “Video (Daily RN)” and a “Leave” button).
4. Tap **“Leave”** to go back.

If you see all of that, the app and flow are working.

---

## If something goes wrong

- **“npm: command not found”**  
  You need Node.js installed. Install it from https://nodejs.org (use the LTS version), then close and reopen the terminal and try again.

- **“Port 8081 is being used”**  
  Another app is using that port. In the terminal, when it asks “Use port 8082 instead?”, type **y** and press **Enter**. Or close the other app that might be using the port (e.g. another Expo or Metro window) and run `npm start` again.

- **App shows “Could not join call” on the Video Call screen**  
  That’s expected until you’re logged in and the real video flow is wired up. The important part is that you reached the Video Call screen after the countdown.

- **QR code doesn’t work on phone**  
  Make sure phone and computer are on the same Wi‑Fi, and that nothing is blocking the connection (e.g. a firewall). Try Option A (press **w** in the terminal) to run in the browser instead.

---

## Summary

1. **.env** in `talk-to-me-mobile` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (same values as your web .env).
2. **Terminal:** `cd talk-to-me-mobile` then `npm start`.
3. **Open app:** Press **w** for browser, or scan QR code with Expo Go on your phone.
4. **Test:** Tap “Go to Waiting Room” → “Start call” → watch countdown → see Video Call screen → tap “Leave”.

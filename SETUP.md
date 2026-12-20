# Roomshare: what you need to do

This guide is written for a non-developer. Do the parts in order. Each part ends with
something you can see working. You can stop after Part 1 and come back later.

If you get stuck at any step, copy the exact error message and paste it into your
Claude chat. That is the fastest way to get unstuck.

---

## Part 1. Run the app on your own phone (about 20 minutes, free)

The app starts in **demo mode**: you sign up with any phone number, the codes are shown
on screen, and everyone you match with is a sample person. Nothing is sent anywhere.

1. **Install Node.js** (the engine that runs the app's tools).
   Go to https://nodejs.org, download the **LTS** version, and install it with the
   default options.
2. **Get the code onto your computer.**
   On https://github.com/Awnishk23/roomshare press the green **Code** button, then
   **Download ZIP**. Unzip it somewhere easy, like your Desktop.
   (Once you are comfortable, install **GitHub Desktop** instead so you can pull
   new changes with one click.)
3. **Open a terminal in that folder.**
   - Windows: open the unzipped folder, click the address bar, type `cmd`, press Enter.
   - Mac: right-click the folder, choose **New Terminal at Folder**.
4. **Install the app's parts.** Type this and press Enter (it takes a few minutes):
   ```
   npm install
   ```
5. **Start the app.** Type:
   ```
   npm start
   ```
   A QR code appears.
6. **Open it on your phone.** Install **Expo Go** from the Play Store or App Store.
   - Android: open Expo Go and tap **Scan QR code**.
   - iPhone: point the Camera app at the QR code.
   Your phone and computer must be on the same Wi-Fi. If it does not connect, stop the
   app (Ctrl+C) and run `npx expo start --tunnel` instead.
7. **Or open it in your browser:** with the app running, press `w` in the terminal.

✅ You should see the yellow Roomshare welcome screen with a **DEMO** tag.

---

## Part 2. Create the real backend on Supabase (about 30 minutes, free)

Supabase stores real users, handles sign-in codes and runs live chat.

1. **Create an account** at https://supabase.com and click **New project**.
   - Name: `roomshare`
   - Database password: click **Generate**, then save it in your password manager.
   - Region: **South Asia (Mumbai)**, so Indian users' data stays in India.
2. **Create the database.** In your project open **SQL Editor**, click **New query**,
   open the file `supabase/migrations/20261220000000_init.sql` from the code folder in
   Notepad (or TextEdit), copy everything, paste it in, and press **Run**.
   ✅ You should see "Success. No rows returned". In **Table Editor** you now have
   tables such as `users`, `preferences`, `connections` and `messages`.
3. **Turn on phone sign-in for testing** (no real SMS yet).
   - Go to **Authentication > Sign In / Providers > Phone** and switch it on.
   - SMS provider: choose **Twilio** and type `test` into each Twilio box. Supabase
     needs some provider filled in, but it never sends to test numbers.
   - In **Test Phone Numbers and OTPs** add your test numbers with a fixed code,
     for example: `919999900001=123456, 919999900002=123456`
     (91 plus the 10-digit number, no plus sign or spaces).
   - Pick a **Test OTPs Valid Until** date a few months away and press **Save**.
4. **Send the server code to Supabase.** In the terminal, in the code folder, run these
   one by one. The first opens your browser to log in.
   ```
   npx supabase login
   npx supabase link --project-ref YOUR-PROJECT-REF
   npx supabase functions deploy
   npx supabase secrets set DEV_SHOW_CODES=true
   ```
   If it asks for a database password, use the one you saved in step 1.
   Your project ref is the part of your Supabase address between `https://` and
   `.supabase.co` (also under **Project Settings > General**).
   `DEV_SHOW_CODES=true` shows work email codes on screen while you test. You will
   remove it before launch (Part 4).
5. **Connect the app to Supabase.**
   - In Supabase click **Connect** (top of the page) or go to
     **Project Settings > API Keys**. Copy the **Project URL** and the
     **Publishable key** (starts with `sb_publishable_`). These two are safe to put in
     the app. Never copy the **secret** key into the app.
   - In the code folder, make a copy of `.env.example` and name it `.env`.
     Paste the two values after the `=` signs and save.
6. **Restart the app** (Ctrl+C, then `npm start`).

✅ The **DEMO** tag is gone. Sign up with test number `9999900001` and code `123456`.
Do it again with `9999900002` on another phone or browser, and the two test people can
match, send requests and chat live. You will see the rows appear in **Table Editor**.

> Nobody will match until there are at least two people whose budget, dates, gender
> preference and dealbreakers fit. Make your two test profiles similar.

---

## Part 3. Show it to real people (when Part 2 works)

1. Share the web version: run `npm run export:web`, then drag the `dist` folder onto
   https://app.netlify.com/drop (free). You get a link anyone can open.
   (Real sign-in needs Part 4's SMS setup, or add each tester's number as a test
   number in step 2.3.)
2. Get 20 to 100 people moving to Bengaluru to try it, and watch the funnel in
   Supabase: profiles in `users`, requests in `connections`, move-ins in
   `connections.moved_in`.

---

## Part 4. Before a public launch

These need your business details and take time, so start early.

1. **Real SMS codes (MSG91).** Register your business and your SMS template on the
   DLT portal (needed for any SMS in India, takes about 2 weeks). Then in MSG91 create
   an OTP/Flow template with a variable named `otp`, for example
   `Your Roomshare code is ##otp##`. Then:
   ```
   npx supabase secrets set MSG91_AUTH_KEY=... MSG91_TEMPLATE_ID=...
   ```
   In Supabase go to **Authentication > Hooks**, add a **Send SMS hook**, type
   **HTTPS**, URL `https://YOUR-PROJECT-REF.supabase.co/functions/v1/send-sms`.
   Copy the secret it shows and run
   `npx supabase secrets set SEND_SMS_HOOK_SECRET=...`
2. **Real work email codes (Resend).** Create a Resend account, add and verify your
   domain (for example `roomshare.in`), create an API key, then:
   ```
   npx supabase secrets set RESEND_API_KEY=... EMAIL_FROM="Roomshare <verify@yourdomain.in>"
   npx supabase secrets unset DEV_SHOW_CODES
   ```
3. **Company names (optional).** In **Table Editor > company_domains** add rows like
   `infosys.com` → `Infosys` so badges show the exact company name.
4. **Handle reports.** Check **Table Editor > reports** daily. To ban someone, open
   their row in `users` and set `status` to `banned`.
5. **Privacy policy and terms.** Get them reviewed by a lawyer (DPDP Act 2023).
6. **Store apps.** Create an Expo account at https://expo.dev, then
   `npx eas-cli@latest build --platform android` builds the Play Store file in the
   cloud. You need a Google Play developer account (one-time $25). iPhone needs an
   Apple developer account ($99 a year).

---

## Keep building with Claude

Ask in your Claude project for any change, for example "add a photo to profiles" or
"let people filter by company". Claude edits the code, opens a pull request on
GitHub, and you press **Merge** when you are happy. Then download the new code (or
pull it in GitHub Desktop) and run `npm start` again.

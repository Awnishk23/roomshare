# Roomshare: what you need to do

This guide is written for a non-developer. Do the parts in order. Each part ends with
something you can see working. You can stop after Part 1 and come back later.

If you get stuck at any step, copy the exact error message and paste it into your
Claude chat. That is the fastest way to get unstuck.

---

## Part 1. Run the app on your own phone (about 20 minutes, free)

The app is connected to your Supabase project **roomshare** (Mumbai). Before anyone
can sign in, finish Part 2 step 1 (phone sign-in), which takes 5 minutes.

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

✅ You should see the yellow Roomshare welcome screen, with no **DEMO** tag.

**Want the demo with sample people instead?** Make a copy of `.env.example`, name it
`.env`, change the line `EXPO_PUBLIC_DEMO=` to `EXPO_PUBLIC_DEMO=true`, save, and
restart the app. Delete the `.env` file to go back to the real app.

---

## Part 2. Finish the Supabase setup (about 10 minutes, free)

Supabase stores real users, handles sign-in codes and runs live chat. Claude already
created the **roomshare** project (Mumbai region), built the database tables and
uploaded the server code. Two things can only be done by you in the Supabase website.
Open https://supabase.com/dashboard and click the **roomshare** project.

1. **Turn on phone sign-in for testing** (no real SMS yet).
   - Go to **Authentication > Sign In / Providers > Phone** and switch it on.
   - SMS provider: choose **Twilio** and type `test` into each Twilio box. Supabase
     needs some provider filled in, but it never sends to test numbers.
   - In **Test Phone Numbers and OTPs** add your test numbers with a fixed code,
     for example: `919999900001=123456, 919999900002=123456`
     (91 plus the 10-digit number, no plus sign or spaces).
   - Pick a **Test OTPs Valid Until** date a few months away and press **Save**.
2. **Show work email codes on screen while testing.**
   Go to **Edge Functions > Secrets**, add a secret named `DEV_SHOW_CODES` with the
   value `true`, and press **Save**. You will remove it in Part 3.

✅ Sign up with test number `9999900001` and code `123456`. Do it again with
`9999900002` on another phone or browser, and the two test people can match, send
requests and chat live. You will see the rows appear in **Table Editor**.

> Nobody will match until there are at least two people whose budget, dates, gender
> preference and dealbreakers fit. Make your two test profiles similar.

**Changing the server code later** (only if Claude asks you to): in the terminal, in
the code folder, run `npx supabase login`, then
`npx supabase link --project-ref ftbmkkskraspugxwnxrc`, then
`npx supabase functions deploy`. Claude can usually do this for you instead.

---

## Part 3. Open it to real testers (about 15 minutes, free)

Real SMS codes need DLT registration (Part 4), which takes about two weeks. Until
then, testers sign in with **email**, which is what the sign-up screen shows
first. If someone tries a phone number, the app tells them to use email for now.
If they use their work email, they get the
"Verified at company" badge in the same step.

Supabase's built-in email only sends to your own team's addresses, so the codes
are sent from a **Gmail account** instead. That is free and covers about 500
emails a day, enough for a pilot. The same account also sends work email codes and
the email alerts (new request, request accepted, new message).

1. **Make a Gmail account for Roomshare** (for example `roomshare.team@gmail.com`),
   or use one you have. Testers will see this address as the sender.
2. **Turn on 2-Step Verification** for it: https://myaccount.google.com/security
3. **Create an app password:** go to https://myaccount.google.com/apppasswords,
   type the name `Roomshare` and press **Create**. Copy the 16-letter password it
   shows. (This is not your normal Gmail password, and you can delete it any time.)
4. **Send sign-in codes through Gmail.** In Supabase go to
   **Authentication > Emails > SMTP Settings**, switch on **Custom SMTP** and fill in:
   - Sender email: your Gmail address, sender name: `Roomshare`
   - Host: `smtp.gmail.com`, port: `465`
   - Username: your Gmail address, password: the app password from step 3
   Press **Save**. Then in **Authentication > Rate Limits** raise
   **emails sent per hour** to `100` and press **Save**.
5. **Make the emails show a code** (the app asks for a code, not a link).
   In **Authentication > Emails > Templates**, open **Magic Link**, replace the
   message body with the text below, and press **Save**. Do the same for
   **Confirm signup**.
   ```
   <h2>Your Roomshare code</h2>
   <p>Enter this code in the app: <strong>{{ .Token }}</strong></p>
   <p>If you did not ask for this, you can ignore this email.</p>
   ```
6. **Let the server send alerts too.** In **Edge Functions > Secrets** add
   `SMTP_USER` (your Gmail address) and `SMTP_PASS` (the app password), and delete
   the `DEV_SHOW_CODES` secret so work email codes are emailed instead of shown
   on screen.

✅ On https://lively-cassata-94dcd1.netlify.app tap **Get started**, type your email and you get a code. When someone sends you a request,
you get an email too. Anyone can turn emails off in the **Me** tab.
If codes go to spam, ask testers to check there and mark it "Not spam".

**Then share it.** Send the link to 20 to 100 people moving to Bengaluru. The
**Invite a friend** button (Me tab, and empty Matches or Chats screens) lets
testers pass it on. Netlify rebuilds the site a few minutes after every merge.
Shared links show a Roomshare preview card on WhatsApp. Testers can also add the
site to their home screen (Chrome menu > **Add to Home screen**, or Safari's
Share button > **Add to Home Screen**) and it opens like an app.

**Android test app (free).** Testers on Android can also install Roomshare as a
real app. On GitHub open your repo > **Releases** and the newest **Android test app**,
download `roomshare.apk` and send the file to testers (WhatsApp works). On the phone
they tap the file and allow "Install unknown apps" for WhatsApp or Files when asked.
To make a new one after changes, go to **Actions > Android test app > Run workflow**
(about 20 minutes). This test file can't go on the Play Store; see Part 4.

**Automatic reminder emails.** Every day at 10 am, Roomshare emails people who
haven't answered a request for 2 days, and asks pairs who connected 14 days ago
"Did you move in together?". That answer is the main number in `pilot_numbers()`.
Nothing to set up. They respect each person's Email alerts switch.

**Find your ambassadors.** Every tester's **Invite a friend** button shares their
own link, and the Me tab shows how many people joined with it. To see who brought
in the most people, run `select * from top_inviters;` in the SQL Editor. Those are
the people to ask to be campus or company ambassadors.

**Check how the pilot is going.** In Supabase open **SQL Editor > New query**, type
`select * from pilot_numbers();` and press **Run**. You see the blueprint's launch
numbers (finished sign-up, verified, mutual accepts within 7 days, move-ins,
reports) next to their targets.

---

## Part 4. Before a public launch

These need your business details and take time, so start early.
Commands that start with `npx supabase` need the `login` and `link` commands from the
end of Part 2 first. You can also add each secret in **Edge Functions > Secrets**.

1. **Real SMS codes (MSG91).** Email sign-in (Part 3) keeps working alongside it.
   Register your business and your SMS template on the DLT portal (needed for any
   SMS in India, takes about 2 weeks). Then in MSG91 create
   an OTP/Flow template with a variable named `otp`, for example
   `Your Roomshare code is ##otp##`. Then:
   ```
   npx supabase secrets set MSG91_AUTH_KEY=... MSG91_TEMPLATE_ID=...
   ```
   In Supabase go to **Authentication > Hooks**, add a **Send SMS hook**, type
   **HTTPS**, URL `https://ftbmkkskraspugxwnxrc.supabase.co/functions/v1/send-sms`.
   Copy the secret it shows and run
   `npx supabase secrets set SEND_SMS_HOOK_SECRET=...`
2. **Email from your own domain (Resend).** Gmail is fine for a pilot, but for launch
   send from your own domain so emails look trustworthy and skip spam. Buy a domain
   (for example `roomshare.in`), create a free Resend account at https://resend.com,
   add and verify the domain under **Domains**, and create an API key. Then:
   - In **Authentication > Emails > SMTP Settings** change the host to
     `smtp.resend.com`, username `resend`, password the Resend key, and the sender
     to `hello@yourdomain.in`.
   - In **Edge Functions > Secrets** add `RESEND_API_KEY` and `EMAIL_FROM`
     (`Roomshare <hello@yourdomain.in>`). Resend is used instead of Gmail once
     this key exists.
   Make sure the `DEV_SHOW_CODES` secret is gone before launch.
3. **Company names (optional).** In **Table Editor > company_domains** add rows like
   `infosys.com` → `Infosys` so badges show the exact company name.
4. **Handle reports.** Once a day, open **SQL Editor > New query**, type
   `select * from reports_to_review;` and press **Run** to see open reports with
   names and how many times that person was reported. To ban someone, run
   `select ban_user('paste-their-reported_id-here');` (their chats close and they
   vanish from matches). To close a report with no action, run
   `select dismiss_report(12);` with the report's id.
5. **Privacy policy and terms.** They are live at `/privacy`, `/terms` and
   `/delete-data` on the site, in plain words. Get them reviewed by a lawyer
   (DPDP Act 2023) before a paid launch.
6. **Store apps.** Create an Expo account at https://expo.dev, then
   `npx eas-cli@latest build --platform android` builds the Play Store file in the
   cloud. You need a Google Play developer account (one-time $25). iPhone needs an
   Apple developer account ($99 a year). The listing text, Data safety answers,
   icon, feature graphic and screenshots are ready in the "Roomshare Play Store
   listing" doc and the project's `roomshare-app/play-store` folder. New personal
   Play accounts must run a closed test with at least 12 testers for 14 days first.

---

## Keep building with Claude

Ask in your Claude project for any change, for example "add a photo to profiles" or
"let people filter by company". Claude edits the code, opens a pull request on
GitHub, and you press **Merge** when you are happy. The website updates itself a few
minutes later. To run it on your computer, download the new code (or pull it in
GitHub Desktop) and run `npm start` again.

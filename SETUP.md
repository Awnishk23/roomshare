# Roomshare: what you need to do

This guide is written for a non-developer. Do the parts in order. Each part ends with
something you can see working. You can stop after Part 1 and come back later.

If you get stuck at any step, copy the exact error message and paste it into your
Claude chat. That is the fastest way to get unstuck.

---

## Part 1. Run the app on your own phone (about 20 minutes, free)

The app is connected to your Supabase project **roomshare** (Mumbai). Before anyone
can sign in, finish Part 3 steps 1 to 5 (email codes), which takes about 15 minutes.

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

1. **Switch phone sign-in off.** People sign in with an email code, which is free.
   Text message codes cost money, so the app does not use them.
   Go to **Authentication > Sign In / Providers > Phone**, switch it off if it is on,
   and press **Save**.
2. **Show work email codes on screen while testing.**
   Go to **Edge Functions > Secrets**, add a secret named `DEV_SHOW_CODES` with the
   value `true`, and press **Save**. You will remove it in Part 3.

✅ Both settings are saved. Do Part 3 steps 1 to 5 next so sign-in codes reach people
by email. Then sign up with two different email addresses, on two phones or browsers,
and the two test people can match, send requests and chat live. You will see the rows
appear in **Table Editor**.

> Nobody will match until there are at least two people whose dates, gender
> preference and dealbreakers fit. Make your two test profiles similar.

**Changing the server code later** (only if Claude asks you to): in the terminal, in
the code folder, run `npx supabase login`, then
`npx supabase link --project-ref ftbmkkskraspugxwnxrc`, then
`npx supabase functions deploy`. Claude can usually do this for you instead.

---

## Part 3. Open it to real testers (about 15 minutes, free)

Testers sign in with a code sent to their **email**. If they use their work email,
they get the "Verified at company" badge in the same step.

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
   Back in **SMTP Settings**, set **Minimum interval per user** to `15` seconds and press
   **Save**. That is how long people wait before they can ask for another code. (It is
   60 unless you change it, and only you can change it.)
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

✅ On https://lively-cassata-94dcd1.netlify.app tap **Sign up**, type your email and you get a code.
Then you make a username and password, and use those with **Sign in** from then on. People
who forgot their password, or joined before passwords existed, tap **Sign in with an email
code** on that page. When someone sends you a request,
you get an email too. Anyone can turn emails off in the **Me** tab.
If codes go to spam, ask testers to check there and mark it "Not spam".

**Then share it.** Send the link to 20 to 100 people moving to Bengaluru. The
**Invite a friend** button (Me tab, and empty Matches or Chats screens) lets
testers pass it on. The host rebuilds the site a few minutes after every merge.
Shared links show a Roomshare preview card on WhatsApp. Testers can also add the
site to their home screen (Chrome menu > **Add to Home screen**, or Safari's
Share button > **Add to Home Screen**) and it opens like an app.

**Website host: Cloudflare Pages (free).** It allows 500 website updates a month.
You set it up once:
1. Make a free account at https://dash.cloudflare.com/sign-up.
2. Open **Workers & Pages > Create application**. At the bottom of the page choose
   **Get started** (or **Continue to Pages**), then **Import an existing Git repository**.
3. Pick **GitHub**, allow **Only select repositories** and choose `roomshare`. Press
   **Begin setup**.
4. Fill in: production branch `main`, framework preset **None**, build command
   `node scripts/build-web.mjs`, build output directory `dist`. Leave the rest empty.
5. Press **Save and Deploy**, wait a few minutes, and send Claude the new address
   (it ends in `.pages.dev`). Claude then updates the invite links and emails.

✅ The new address opens Roomshare. Testers sign in again there once, with the same
username and password. Everyone's profiles, chats and pictures stay in Supabase.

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

**Profile pictures.** People can add, change or remove a picture from the **Me** tab,
or while signing up. Pictures are private files in Supabase (**Storage >
profile-photos**), shrunk before upload so they take little space. Only signed-in
members see them. If someone's picture is reported and breaks the rules, open the folder
named after their `reported_id` there and delete the file.
The Android test app needs a new build to get this feature.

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

1. **Email from your own domain (Resend).** Gmail is fine for a pilot, but for launch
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
2. **Approve companies for the Verified badge.** Only companies on your list give the
   badge, so nobody can fake one with a lookalike address. The list is in
   **Table Editor > company_domains**. When people confirm a work email from a company
   that is not there, they wait for you. Once a day, open **SQL Editor > New query** and run
   `select * from companies_to_approve;`. Check that each address really belongs to that
   company (open its website), then run `select approve_company('acme.in', 'Acme');` and
   everyone waiting gets the badge. Never approve free or throwaway email sites.
3. **Handle reports.** Once a day, open **SQL Editor > New query**, type
   `select * from reports_to_review;` and press **Run** to see open reports with
   names and how many different people reported that person (each member can report
   someone only once). To ban someone, run
   `select ban_user('paste-their-reported_id-here');` (their chats close, they
   vanish from matches, and the same email cannot join again, even if they already
   deleted their account). To undo a ban, run `select unban_user('paste-their-id-here');`. To close a report with no action, run
   `select dismiss_report(12);` with the report's id.
4. **Privacy policy and terms.** They are live at `/privacy`, `/terms` and
   `/delete-data` on the site, in plain words. Get them reviewed by a lawyer
   (DPDP Act 2023) before a paid launch.
5. **Store apps.** Create an Expo account at https://expo.dev, then
   `npx eas-cli@latest build --platform android` builds the Play Store file in the
   cloud. You need a Google Play developer account (one-time $25). iPhone needs an
   Apple developer account ($99 a year). The listing text, Data safety answers,
   icon, feature graphic and screenshots are ready in the "Roomshare Play Store
   listing" doc and the project's `roomshare-app/play-store` folder. New personal
   Play accounts must run a closed test with at least 12 testers for 14 days first.

---

## Keep building with Claude

Ask in your Claude project for any change, for example "let me sort matches by move-in date" or
"let people filter by company". Claude edits the code, opens a pull request on
GitHub, and you press **Merge** when you are happy. The website updates itself a few
minutes later. To run it on your computer, download the new code (or pull it in
GitHub Desktop) and run `npm start` again.

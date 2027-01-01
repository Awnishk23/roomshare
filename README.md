# Roomshare

**Live site:** https://roomshare-2u1.pages.dev/welcome

Roommate matching for people moving to a new Indian city for work. Verified people,
real compatibility, lower rent. Launching in Bengaluru.

One codebase runs as an **Android app, iPhone app and website** (Expo / React Native),
backed by **Supabase** (database, sign-in, live chat, server functions).

> **New here? Start with [SETUP.md](SETUP.md).** It explains, step by step and without
> jargon, how to try the app today and how to connect it to a real backend.

## What's in the app

| Screen | What it does |
| --- | --- |
| Welcome | Value line, "Sign up" for new people and "Sign in" for existing accounts |
| Email | Sign up with a one-time code by email (a work email also gives the badge), then make a username and password |
| Sign in | Username (or email) and password. An email code is the way in for a forgotten password or an older account without one |
| Work email | Code sent to your company email gives a "Verified at Company" badge when the company is on the approved list |
| Basics | Name, background, budget, areas, move-in date, has a flat or needs one (with room details: BHK, rent, deposit, furnishing) |
| Questionnaire | 12 lifestyle questions in 6 short steps, each with "Don't care / Prefer / Dealbreaker" |
| Profile preview | How others see you |
| Matches | Ranked list with a 0 to 100 score, top three reasons, a search box (name, area, job, verified company), saved people, sorting, and filters (price, move-in date, food, gender, verified and more) |
| Match detail | Score breakdown and answers side by side |
| Requests | Accept or decline people who said Interested |
| Chats | Live one-to-one chat with unread dots, share your number, plan a meeting (and tell a friend), agree house rules, a rent split calculator, report, block (and unblock from the Me tab) |
| Moving checklist | What to do before meeting, paying, signing and moving in, plus India's helpline numbers |
| Move-in check | "Did you move in together?" 14 days after connecting |
| Me | Edit profile, women-only mode, email alerts, hide profile, safety tips, invite a friend (personal link with a count of who joined), sign out, delete account |
| Privacy, Terms, Delete my data | Plain-language legal pages, also public on the website |

## Two modes

- **Real mode** (default): connects to the Roomshare Supabase project
  (`ftbmkkskraspugxwnxrc`, Mumbai) set in `src/data/config.js`. `EXPO_PUBLIC_SUPABASE_URL`
  and `EXPO_PUBLIC_SUPABASE_KEY` in `.env` point it at a different project.
- **Demo mode** (`EXPO_PUBLIC_DEMO=true` in `.env`): everyone else is one of 44 sample
  Bengaluru profiles, codes are shown on screen, replies are scripted, data stays on the device.

Both modes implement the same functions (`src/data/demo.js` and `src/data/supabase.js`),
so screens never care which one is running.

## Project layout

```
src/app/                  Screens (Expo Router: every file is a route)
  onboarding/             email, work-email, basics, questions, preview
  (tabs)/                 matches, requests, chats, me
  person/[id].js          match detail
  chat/[id].js            chat
  move-in/[id].js         move-in check
src/components/           Buttons, chips, cards, icons, top menu, first-page picture, report/block dialogs
src/data/                 demo.js, supabase.js, samples.js (demo people), profile.js
src/lib/engine.js         re-exports the matching engine
supabase/
  migrations/             database tables, privacy rules and server-side actions (SQL)
  functions/_shared/      engine.js (the matching engine, shared with the app)
  functions/matches/      ranks people on the server so private data stays private
  functions/work-email/   sends and checks work email codes (Resend)
  functions/delete-account/
  functions/notify/       emails people about new requests, accepts and messages (Gmail or Resend)
tests/                    matching engine tests (npm test)
```

## How matching works

`supabase/functions/_shared/engine.js` implements the blueprint:

1. **Hard filters:** same city, move-in dates within
   30 days, gender preference, women-only mode, not both already having a flat, and
   no dealbreaker broken (checked both ways). Price range and smoking never hide
   anyone: a price range two or more bands apart, or a broken smoking dealbreaker,
   cuts the score sharply and is named on the card.
2. **Weighted score (0 to 100):** location 20, budget 15, cleanliness 15, sleep and
   work rhythm 15, smoking and drinking 10, guests and home vibe 10, food 10, shared
   background 5. "Don't care" counts a quarter. The score is the average of both
   people's view. Unverified people rank 10% lower.

## Privacy and safety

- Row level security on every table: people only read and write their own rows.
- Other people's profiles come only from the `matches` server function, which returns
  first name, company, age range, answers and logistics. Never phone or email.
- Requests, accepting, sharing a number, blocking and the move-in answer go through
  SQL functions that check the rules (`send_interest`, `respond_interest`,
  `share_my_number`, `block_user`, `unblock_user`, `set_moved_in`).
- Chat opens only after both people say Interested.
- Delete account removes everything (DPDP Act, right to erasure).

## Commands

```bash
npm install        # once
npm start          # run the app (scan the QR code with Expo Go, or press w for web)
npm test           # run the matching engine tests
npm run export:web # build the website into dist/
```

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npm test                    # matching engine tests
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run `npm test` and a web export before declaring any task done.

## This project (Roomshare)

- Plain JavaScript (no TypeScript). Product owner is non-technical: keep user-facing text plain and friendly, and keep SETUP.md current when setup steps change.
- Screens live in `src/app/`. Data access only through `api` from `src/data` (never call Supabase from a screen).
- Every data function exists twice with the same signature: `src/data/demo.js` (demo mode, sample people) and `src/data/supabase.js` (real mode). Change both together.
- The matching engine is `supabase/functions/_shared/engine.js`, shared by the app and the `matches` Edge Function. Keep it dependency-free. Run `npm test` after changing it.
- Database changes go in a NEW file in `supabase/migrations/` (never edit an applied migration). Every table needs row level security. Anything touching two users goes through a `security definer` SQL function or an Edge Function.
- The gender and women-only rules exist twice: `hardFilter` in the engine and `gender_settings_fit` in the database. Change both together. A new or changed question also needs a migration that updates `real_answer`.
- The rule for names exists twice: `nameOk` in `src/lib/name.js` and `real_name` in the database. Change both together.
- Never send phone numbers or emails to other users. Public profile fields are listed in `publicView` in `supabase/functions/matches/index.js`.
- Before finishing: `npm test` and `npx expo export --platform web` must succeed.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.js` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

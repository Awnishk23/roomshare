// Builds the website into dist/, ready for Cloudflare Pages (node scripts/build-web.mjs).
// Cloudflare Pages skips every folder named node_modules when it uploads a site, and
// Expo puts icons such as the Back arrow in dist/assets/node_modules. So we rename it.
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OLD = 'assets/node_modules';
const NEW = 'assets/packages';

// Temporary, for the design demo: previews show sample people. Never on main (the live site).
if (process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== 'main') process.env.EXPO_PUBLIC_DEMO = 'true';

execSync('npx expo export --platform web', { stdio: 'inherit' });

if (existsSync(join('dist', OLD))) {
  renameSync(join('dist', OLD), join('dist', NEW));
  const js = 'dist/_expo/static/js/web';
  let changed = 0;
  for (const name of readdirSync(js)) {
    const text = readFileSync(join(js, name), 'utf8');
    const next = text.replaceAll(`/${OLD}/`, `/${NEW}/`).replaceAll(`/${OLD}"`, `/${NEW}"`);
    if (next !== text) { writeFileSync(join(js, name), next); changed += 1; }
  }
  // Stop the release rather than publish a site with missing icons.
  if (!changed) throw new Error(`Moved ${OLD} but found no links to update.`);
}

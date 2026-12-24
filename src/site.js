// The website's public address, used in invite links and help pages. When it changes, also
// change og:image in public/index.html and APP_URL in the notify and matches Edge Functions.
export const SITE_URL = process.env.EXPO_PUBLIC_APP_URL || 'https://lively-cassata-94dcd1.netlify.app';
export const SITE_NAME = SITE_URL.replace(/^https?:\/\//, '');

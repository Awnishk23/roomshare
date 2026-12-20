import { LegalPage } from '../components/legal';

const SECTIONS = [
  ['Delete it yourself (fastest)',
    '1. Open Roomshare in the app or at lively-cassata-94dcd1.netlify.app and sign in.',
    '2. Go to the Me tab and tap "Delete my account".',
    '3. Tap "Delete everything". It happens straight away.'],
  ['What gets deleted',
    'Your sign-in, profile, answers, matches, requests, chats, blocks and work verification are all deleted for good.',
    'Reports you made about other people are kept without your name, so we can still act on them.'],
  ['Can\'t sign in?',
    'Email us from the address you used to sign up, or tell us the phone number you used, and we will delete your account within 7 days.'],
];

export default function DeleteData() {
  return <LegalPage title="Delete your Roomshare data" sections={SECTIONS} />;
}

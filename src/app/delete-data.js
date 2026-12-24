import { LegalPage } from '../components/legal';
import { SITE_NAME } from '../site';

const SECTIONS = [
  ['Delete it yourself (fastest)',
    `1. Open Roomshare in the app or at ${SITE_NAME} and sign in.`,
    '2. Go to the Me tab and tap "Delete my account".',
    '3. Tap "Delete everything". It happens straight away.'],
  ['What gets deleted',
    'Your sign-in, profile, picture, answers, matches, requests, chats, blocks and work verification are all deleted for good.',
    'Reports you made about other people are kept without your name, so we can still act on them.',
    'If someone reported or blocked you, or you were banned, we keep a scrambled form of your email, and any reports with your first name. This stops banned and blocked people from coming back with a new account.'],
  ['Can\'t sign in?',
    'Email us from the address you used to sign up, and we will delete your account within 7 days.'],
];

export default function DeleteData() {
  return <LegalPage title="Delete your Roomshare data" sections={SECTIONS} />;
}

import { LegalPage } from '../components/legal';

const SECTIONS = [
  ['Who can use Roomshare',
    'You must be 18 or older, and use your own email. One account per person.'],
  ['Be honest and respectful',
    'Use your real first name and true answers. If you add a picture, use one of yourself that you have the right to share. Do not harass, threaten, scam or discriminate against anyone. Do not ask for money or deposits through Roomshare.',
    'We can hide or ban accounts that break these rules, or that other members report and we confirm.'],
  ['Meeting people',
    'Roomshare introduces you to people. It does not check their background, and it is not part of any rental agreement between you.',
    'Video call first, meet in a public place, and never pay a deposit before you have seen the flat. You are responsible for your own decisions.'],
  ['The service',
    'Roomshare is free while we test it. Features may change, and the service may sometimes be unavailable.',
    'To the extent the law allows, we are not responsible for losses that come from using Roomshare or from your dealings with other members.'],
  ['Ending your account',
    'You can delete your account at any time from the Me tab. We may close accounts that break these terms.'],
  ['Law',
    'These terms are governed by the laws of India.'],
];

export default function Terms() {
  return <LegalPage title="Terms of use" intro="By using Roomshare you agree to these terms." sections={SECTIONS} />;
}

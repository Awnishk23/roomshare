import { LegalPage } from '../components/legal';

const SECTIONS = [
  ['What we collect',
    'Your email, used to confirm it is you and to send you sign-in codes, and the username you choose. Your password is stored scrambled, so nobody can read it, including us.',
    'Your work email, if you choose to verify it. We keep the company name so we can show your "Verified" badge.',
    'Your profile: a picture if you add one, first name, gender, age range, hometown, languages, role, areas, budget, move-in date, whether you have a flat, your lifestyle answers, a short bio and interests.',
    'Your activity in the app: who you sent or accepted requests from, your chat messages, reports, blocks and your answer to "Did you move in together?".',
    'The people you save and your moving checklist ticks stay on your own device. We never receive them.'],
  ['What other people see',
    'Other members see your picture (if you added one), first name, company (if verified), age range, role, areas, budget, move-in date and your lifestyle answers.',
    'They never see your email or username. Your phone number is only shared if you choose to share it yourself in a chat.'],
  ['How we use it',
    'To find and rank roommate matches, to run chat, to send you sign-in codes and (if you leave them on) email alerts about requests and messages, and to keep the community safe by reviewing reports.',
    'We do not sell your data and we do not show ads.'],
  ['Where it is stored',
    'Your data is stored with Supabase in their Mumbai, India data centre. Emails are sent through Gmail. The website is hosted by Cloudflare.'],
  ['How long we keep it',
    'Until you delete your account. When you do, your profile, picture, answers, requests and chats are deleted straight away. Reports you made about someone else are kept without your name, so we can still act on them.',
    'To keep people safe, a few things stay after an account is deleted: reports about that person with their first name, and a scrambled form of their email if they were reported, blocked or banned. We use it only to recognise a banned or blocked person who comes back.',
    'To stop password guessing, we keep a scrambled form of the internet address behind recent sign-in tries for up to two days.'],
  ['Your rights',
    'Under India\'s Digital Personal Data Protection Act, 2023, you can see, correct and delete your data, and withdraw your consent at any time. You can edit your profile and change or remove your picture from the Me tab, and delete everything with "Delete my account".',
    'Roomshare is for adults (18 and over) only.'],
  ['Changes',
    'If we change this policy in a way that matters, we will tell you in the app before it takes effect.'],
];

export default function Privacy() {
  return <LegalPage title="Privacy policy" intro="Roomshare helps people moving to a new city for work find a compatible roommate. This page explains, in plain words, what we collect and why." sections={SECTIONS} />;
}

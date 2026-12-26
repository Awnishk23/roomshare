// The moving checklist (src/app/checklist.js). Keep each id the same if you reword a
// line, because the ids are how a phone remembers what is ticked.
export const CHECKLIST = [
  { title: 'Before you meet', icon: 'chat', items: [
    ['call', 'Do a video call first', 'Check that the person matches their profile.'],
    ['rules', 'Talk about house rules', 'Rent date, guests, cleaning, food and quiet hours. The chat has a House rules button for this.'],
    ['tell', 'Tell a friend where you are going', 'Plan a meeting in the chat can write the message for you.'],
  ] },
  { title: 'Before you pay anything', icon: 'wallet', items: [
    ['see', 'See the flat yourself', 'Go once in the day and once in the evening. Check water, power backup, phone signal and locks.'],
    ['ids', 'See each other\'s ID and work proof', 'Look at the originals. Do not send photos of your Aadhaar or PAN in chat.'],
    ['owner', 'Check who owns the flat', 'Ask to see a recent electricity or property tax bill in the owner\'s name.'],
    ['allowed', 'Get the owner\'s yes in writing', 'If someone already rents the flat, the owner must agree to you moving in.'],
    ['society', 'Ask about the society\'s rules', 'Some have rules on guests, pets, parking and move-in days or charges.'],
  ] },
  { title: 'Before you sign', icon: 'answers', items: [
    ['names', 'Put every flatmate\'s name on the agreement', 'Without your name on it, it is harder to prove you live there.'],
    ['money', 'Read the money parts', 'Rent, due date, yearly increase, maintenance, deposit, and what can be cut from the deposit.'],
    ['leave', 'Check how you can leave', 'Look for the notice period and any lock-in, which means a time when leaving costs you money.'],
    ['register', 'Ask if it must be registered', 'Rules differ by state and by how long you stay. Ask the owner or a lawyer.'],
  ] },
  { title: 'Moving day', icon: 'home', items: [
    ['receipt', 'Pay by bank transfer or UPI', 'Avoid cash. Keep the receipt for the deposit and first rent.'],
    ['photos', 'Take photos of every room', 'Include any damage, and send them to the owner the same day.'],
    ['meters', 'Note the meter readings', 'Electricity, water and gas, so you do not pay someone else\'s old bills.'],
    ['police', 'Do the police tenant verification', 'Many cities ask for it. The owner usually starts it, online or at the local police station.'],
  ] },
  { title: 'First month', icon: 'calendar', items: [
    ['address', 'Update your address', 'Bank, office and deliveries.'],
    ['review', 'Talk after the first month', 'Go over the house rules again and fix small problems early.'],
  ] },
];

// India-wide numbers, free to call.
export const HELP = [
  { number: '112', title: 'Emergency', text: 'Police, ambulance or fire.' },
  { number: '1930', title: 'Money fraud online', text: 'Call as soon as you can after being cheated. You can also report it at cybercrime.gov.in.' },
  { number: '181', title: 'Women\'s helpline', text: 'Help for women facing abuse or danger.' },
];

import { IS_DEMO } from '../data';

const DAY = 86400000;
// The "Did you move in together?" question appears 14 days after two people connect.
// In demo mode it shows straight away so you can try it.
export const moveInDue = (c) =>
  c.status === 'accepted' && c.movedIn == null &&
  (IS_DEMO || (c.acceptedAt && Date.now() - new Date(c.acceptedAt).getTime() > 14 * DAY));

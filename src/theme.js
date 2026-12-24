// Colours and spacing used across the app. Change the brand here.
import { useWindowDimensions } from 'react-native';

export const C = {
  bg: '#ffffff',
  page: '#f7f5f2', // behind cards
  ink: '#1d1b19',
  mute: '#5f5a52',
  line: '#e7e2d8',
  edge: '#cfc8bb', // outlines of buttons and boxes you can press
  card: '#ffffff',
  soft: '#fff6dc',
  sun: '#ffc23a',
  acc: '#c81f5f',
  accSoft: '#fdeaf1',
  ok: '#1d7a4a',
  okSoft: '#e5f4ea',
  err: '#b3261e',
};

export const SHADOW = '0 1px 2px rgba(29,27,25,0.05), 0 6px 20px rgba(29,27,25,0.05)';

// Computers and large tablets get the website layout, with the menu at the top.
export const useWide = () => useWindowDimensions().width >= 900;

export const AVATAR_COLORS = ['#ffc23a', '#7fd1c7', '#f59ab8', '#a9b8ff', '#ffb27a', '#b6e07a', '#d9b8ff'];
export const avatarColor = (id = '') => AVATAR_COLORS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];

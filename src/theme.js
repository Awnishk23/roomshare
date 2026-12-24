// Colours and spacing used across the app. Change the brand here.
export const C = {
  bg: '#ffffff',
  ink: '#1d1b19',
  mute: '#5f5a52',
  line: '#e7e2d8',
  card: '#ffffff',
  soft: '#fff6dc',
  sun: '#ffc23a',
  acc: '#c81f5f',
  accSoft: '#fdeaf1',
  ok: '#1d7a4a',
  err: '#b3261e',
};

export const AVATAR_COLORS = ['#ffc23a', '#7fd1c7', '#f59ab8', '#a9b8ff', '#ffb27a', '#b6e07a', '#d9b8ff'];
export const avatarColor = (id = '') => AVATAR_COLORS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];

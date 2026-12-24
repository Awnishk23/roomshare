import Svg, { Path, Circle } from 'react-native-svg';
import { C } from '../theme';

// One matching set of icons for the main menu: outlined normally, filled in when
// the tab is open. `line` is the outline; `detail` is drawn on top of it, and turns
// light when the icon is filled so it stays visible.
const ICONS = {
  matches: { line: 'M12 20.3 4.6 13a4.9 4.9 0 0 1 0-6.9 4.8 4.8 0 0 1 6.8 0l.6.6.6-.6a4.8 4.8 0 0 1 6.8 0 4.9 4.9 0 0 1 0 6.9Z' },
  requests: { line: 'M5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9A2.5 2.5 0 0 1 5.5 5Z', detail: 'm6.8 9 5.2 3.9L17.2 9' },
  chats: { line: 'M6.5 4h11A3.5 3.5 0 0 1 21 7.5v6a3.5 3.5 0 0 1-3.5 3.5H12l-4.5 3.7V17h-1A3.5 3.5 0 0 1 3 13.5v-6A3.5 3.5 0 0 1 6.5 4Z', detail: 'M8 8.9h8M8 12.3h5' },
  me: { line: 'M4.5 20.2a7.5 6.2 0 0 1 15 0Z', head: true },
};

export function TabIcon({ name, color, focused, size = 24 }) {
  const { line, detail, head } = ICONS[name];
  const outline = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', fill: focused ? color : 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {head && <Circle cx={12} cy={7.6} r={3.9} {...outline} />}
      <Path d={line} {...outline} />
      {detail && <Path d={detail} {...outline} fill="none" stroke={focused ? C.bg : color} />}
    </Svg>
  );
}

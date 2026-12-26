// Saving people to look at later. Only you can see who you saved.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable } from 'react-native';
import { Button } from './ui';
import { Icon } from './icons';
import { api } from '../data';
import { C } from '../theme';

export function useSaved(onError) {
  const [saved, setSaved] = useState([]);
  useFocusEffect(useCallback(() => { api.getSaved().then(setSaved).catch(() => {}); }, []));
  const toggle = (id) => api.setSaved(id, !saved.includes(id)).then(setSaved).catch((e) => onError(e.message));
  return { saved, toggle };
}

// compact: only the bookmark, for the cards in a list.
export function SaveButton({ name, on, onPress, compact }) {
  const label = on ? `Remove ${name} from saved` : `Save ${name}`;
  if (!compact) return <Button small kind="ghost" icon="bookmark" title={on ? 'Saved' : 'Save'} onPress={onPress} accessibilityLabel={label} style={on && { backgroundColor: C.accSoft, borderColor: C.acc }} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} hitSlop={4}
      style={({ hovered }) => [{ width: 44, height: 40, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', borderColor: on ? C.acc : C.edge, backgroundColor: on ? C.accSoft : C.card }, hovered && { borderColor: C.ink }]}>
      <Icon name="bookmark" size={18} color={on ? C.acc : C.ink} />
    </Pressable>
  );
}

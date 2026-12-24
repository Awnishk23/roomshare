// "Add picture", "Change picture" and "Remove picture" buttons.
import { useState } from 'react';
import { View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Button, Err, s as ui } from './ui';

const SIZE = 640; // pixels on each side, sharp enough for the large view

// Lets you choose a picture from your phone. Returns it as a small square JPEG
// ("data:image/jpeg;base64,..."), or null if you cancel. Saving it as a new file also
// drops hidden details such as where the photo was taken.
async function choosePhoto() {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (r.canceled) return null;
  try {
    const full = await ImageManipulator.manipulate(r.assets[0].uri, { maxWidth: 2048, maxHeight: 2048 }).renderAsync();
    const side = Math.min(full.width, full.height);
    const square = await ImageManipulator.manipulate(full)
      .crop({ originX: Math.floor((full.width - side) / 2), originY: Math.floor((full.height - side) / 2), width: side, height: side })
      .resize({ width: SIZE, height: SIZE })
      .renderAsync();
    const { base64 } = await square.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    return `data:image/jpeg;base64,${base64.replace(/^data:[^,]*,/, '')}`;
  } catch {
    throw new Error('That picture could not be opened. Please try a different one (JPG or PNG).');
  }
}

// onChange gets the new picture, or null when it is removed.
export function PhotoButtons({ photo, onChange }) {
  const [busy, setBusy] = useState(''); // 'choose' | 'remove'
  const [error, setError] = useState('');

  async function run(what, work) {
    setBusy(what); setError('');
    try { await work(); } catch (e) { setError(e.message); }
    finally { setBusy(''); }
  }
  const choose = () => run('choose', async () => { const p = await choosePhoto(); if (p) await onChange(p); });
  const remove = () => run('remove', () => onChange(null));

  return (
    <View>
      <View style={[ui.row, { marginTop: 0 }]}>
        <Button small kind="ghost" icon="camera" title={photo ? 'Change picture' : 'Add picture'} busy={busy === 'choose'} disabled={!!busy} onPress={choose} />
        {photo ? <Button small kind="ghost" title="Remove picture" busy={busy === 'remove'} disabled={!!busy} onPress={remove} /> : null}
      </View>
      <Err>{error}</Err>
    </View>
  );
}

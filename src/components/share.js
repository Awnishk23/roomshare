// Opens the phone's share sheet. Computers copy the text instead.
// Returns 'shared', 'copied', 'closed' or 'failed'.
import { Platform, Share } from 'react-native';

export async function shareText(text) {
  try {
    if (Platform.OS === 'web') {
      if (navigator.share) { await navigator.share({ text }); return 'shared'; }
      await navigator.clipboard.writeText(text);
      return 'copied';
    }
    await Share.share({ message: text });
    return 'shared';
  } catch (e) {
    return e?.name === 'AbortError' ? 'closed' : 'failed';
  }
}

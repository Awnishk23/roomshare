// The robot check on the email code screen, for phones. robotcheck.web.js is the same
// for the website. Both show public/robot-check.html from the live website.
// onToken gets proof that a person is here, or '' when it runs out (after 5 minutes).
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { ROBOT_KEY } from '../data/config';
import { SITE_URL } from '../site';

export function RobotCheck({ onToken }) {
  const onMessage = (e) => {
    try { const m = JSON.parse(e.nativeEvent.data); if (typeof m.robotToken === 'string') onToken(m.robotToken); } catch {}
  };
  return (
    <View style={{ height: 65, marginTop: 16 }}>
      <WebView source={{ uri: `${SITE_URL}/robot-check.html?key=${ROBOT_KEY}` }} originWhitelist={['https://*', 'about:*']}
        style={{ backgroundColor: 'transparent' }} scrollEnabled={false} onMessage={onMessage} />
    </View>
  );
}

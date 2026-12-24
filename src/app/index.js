// First screen: decides where to send you (welcome, finish sign-up, or your matches).
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { api } from '../data';
import { useApp } from '../state';
import { Loading, Err } from '../components/ui';

export default function Index() {
  const { reloadMe } = useApp();
  const [to, setTo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.init()
      .then(async (s) => {
        if (!s.signedIn) return setTo('/welcome');
        if (!s.profileDone) return setTo(s.needsPassword ? '/onboarding/password' : '/onboarding/work-email');
        await reloadMe();
        setTo('/matches');
      })
      .catch((e) => setError(e.message));
  }, [reloadMe]);

  if (to) return <Redirect href={to} />;
  return <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>{error ? <Err>{error}</Err> : <Loading />}</View>;
}

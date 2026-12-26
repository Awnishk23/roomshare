// Me tab: your profile, settings and safety, and your activity.
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, Hint, Button, Card, ListRow, Dialog, Err, Loading, P, Toggle, PageHeading, SectionHeading, s as ui } from '../../components/ui';
import { ProfileCard } from '../../components/profile';
import { PhotoButtons } from '../../components/photo';
import { api, IS_DEMO } from '../../data';
import { InviteButton, useInvites } from '../../components/invite';
import { useApp } from '../../state';
import { C, useWide } from '../../theme';
import { LegalLinks } from '../../components/legal';

export default function Me() {
  const { me, setMe, reloadMe, startEditing } = useApp();
  const invites = useInvites();
  const wide = useWide();
  const [stats, setStats] = useState({ sent: 0, mutual: 0, moved: 0 });
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    reloadMe().catch((e) => setError(e.message));
    api.getConnections().then((cs) => setStats({
      sent: cs.filter((c) => c.mine).length,
      mutual: cs.filter((c) => c.status === 'accepted').length,
      moved: cs.filter((c) => c.movedIn === true).length,
    })).catch(() => {});
  }, [reloadMe]));

  if (!me) return <Screen>{error ? <Err>{error}</Err> : <Loading />}</Screen>;

  async function change(patch) {
    setError('');
    const next = { ...me, ...patch };
    setMe(next);
    try { await api.saveMe(next); await reloadMe(); } catch (e) { setError(e.message); await reloadMe(); }
  }
  async function signOut() { await api.signOut(); setMe(null); router.replace('/welcome'); }
  async function del() {
    setBusy(true);
    try { await api.deleteAccount(); setMe(null); setConfirm(false); router.replace('/welcome'); }
    catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <Screen width={1120}>
      <PageHeading title="Me" icon="user" color={C.accSoft} />
      <Err>{error}</Err>
      <View style={wide && { flexDirection: 'row', alignItems: 'flex-start', gap: 24 }}>
        <View style={[wide && { flex: 1, minWidth: 0 }]}>
          <SectionHeading title="Your profile" icon="user" style={{ marginTop: 0 }} />
          <ProfileCard p={me} />
          <PhotoButtons photo={me.photo} onChange={async (photo) => { await api.setPhoto(photo); await reloadMe(); }} />
          <View style={ui.row}>
            <Button small kind="ghost" icon="edit" title="Edit basics" onPress={() => { startEditing(me); router.push('/onboarding/basics'); }} />
            <Button small kind="ghost" icon="answers" title="Edit answers" onPress={() => { startEditing(me); router.push('/onboarding/questions'); }} />
            {me.verified || me.waitingDomain ? null : <Button small title="Verify work email" onPress={() => router.push('/onboarding/work-email?from=me')} />}
          </View>
          {me.waitingDomain ? <Hint style={{ marginTop: 10 }}>Your work email is confirmed. We are checking {me.waitingDomain}, and your badge will appear once we approve it.</Hint> : null}

          <SectionHeading title="Your activity" icon="list" />
          <Card style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[['Requests sent', stats.sent], ['Mutual accepts', stats.mutual], ['Move-ins', stats.moved]].map(([l, v], i) => (
              <View key={l} style={{ flex: 1, minWidth: 68, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4, borderRadius: 14, backgroundColor: i === 1 ? C.accSoft : C.soft }}>
                <Text style={{ fontSize: 26, fontWeight: '800', color: C.ink }}>{v}</Text>
                <Text style={[ui.hint, { textAlign: 'center', fontSize: 13 }]}>{l}</Text>
              </View>
            ))}
          </Card>

        </View>
        <View style={[wide && { flex: 1.1, minWidth: 0 }]}>
          <SectionHeading title="Settings and safety" icon="shield" style={wide && { marginTop: 0 }} />
          <Card>
            {me.gender === 0 ? (
              <Toggle title="Women-only mode" value={me.womenOnly} disabled={!me.verified && !me.womenOnly} onChange={(v) => change({ womenOnly: v })}
                hint={`See and be seen only by people who joined as women and confirmed a work email. We do not check ID, so video call first.${me.verified ? '' : ' Verify your work email to turn this on.'}`} />
            ) : null}
            <Toggle title="Email alerts" hint="Get an email when someone is interested in you, accepts your request, messages you, or a great new match joins."
              value={me.emailAlerts !== false} onChange={(v) => change({ emailAlerts: v })} />
            <Toggle title="Hide my profile" hint="Pause matching without deleting anything." value={me.status === 'hidden'} onChange={(v) => change({ status: v ? 'hidden' : 'active' })} />
            <View style={{ paddingVertical: 14 }}>
              <Text style={{ fontWeight: '700', color: C.ink, fontSize: 16 }}>Safety tips</Text>
              <Hint>Video call first. Meet in public. Never pay a deposit before seeing the flat. Report anyone who asks for money up front.</Hint>
            </View>
          </Card>
          <Card style={{ paddingVertical: 4 }}>
            <ListRow icon="list" title="Moving checklist and helplines" last onPress={() => router.push('/checklist')} />
          </Card>
          <SectionHeading title="Account" icon="lock" />
          <Card style={{ paddingVertical: 4 }}>
            <ListRow icon="ban" title="Blocked people" onPress={() => router.push('/blocked')} />
            <ListRow icon="lock" title="Username and password" onPress={() => router.push('/onboarding/password?from=me')} />
            <ListRow icon="signout" title="Sign out" onPress={signOut} />
            <ListRow icon="trash" title="Delete my account" danger last onPress={() => setConfirm(true)} />
          </Card>
          <Card style={{ backgroundColor: C.sun, borderColor: C.sun }}>
            <SectionHeading title="Bring your friends" icon="share" style={{ marginTop: 0 }} />
            <Hint style={{ color: C.ink }}>The more people moving to Bengaluru join, the better everyone's matches get.{invites.joined ? ` ${invites.joined} ${invites.joined === 1 ? 'person has' : 'people have'} joined with your link so far. Thank you!` : ''}</Hint>
            <View style={ui.row}><InviteButton kind="primary" /></View>
          </Card>
        </View>
      </View>
      <LegalLinks />

      <Dialog visible={confirm} title="Delete all your data?" onClose={() => setConfirm(false)}>
        <P>Your profile, picture, answers, requests and chats are removed{IS_DEMO ? ' from this device' : ' for good'}. This cannot be undone.</P>
        <View style={ui.row}>
          <Button kind="ghost" title="Cancel" onPress={() => setConfirm(false)} />
          <Button kind="accent" title="Delete everything" busy={busy} onPress={del} />
        </View>
      </Dialog>
    </Screen>
  );
}

// Matches tab: everyone compatible with you, best first, with search and filters.
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { H2, Hint, Button, Empty, Err, Loading, Label, Chips, SearchField, s as ui } from '../../components/ui';
import { InviteButton } from '../../components/invite';
import { MatchCard, STATUS_TEXT } from '../../components/profile';
import { AREAS, HOUSING } from '../../lib/engine';
import { searchMatches } from '../../lib/search';
import { api, IS_DEMO } from '../../data';

const MIN_SCORES = [{ label: 'Any score', value: 0 }, { label: '60+', value: 60 }, { label: '70+', value: 70 }, { label: '80+', value: 80 }];

export default function Matches() {
  const [data, setData] = useState(null);
  const [conns, setConns] = useState({});
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [f, setF] = useState({ min: 0, area: '', housing: -1 });
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const [m, cs] = await Promise.all([api.getMatches(), api.getConnections()]);
      setData(m);
      setConns(Object.fromEntries(cs.map((c) => [c.other.id, c])));
      setError('');
    } catch (e) { setError(e.message); }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    return api.subscribeConnections(load);
  }, [load]));

  async function interested(id) {
    setBusyId(id);
    try { await api.sendInterest(id); await load(); } catch (e) { setError(e.message); }
    finally { setBusyId(null); }
  }

  if (!data) return <View style={{ flex: 1, padding: 16 }}>{error ? <><Err>{error}</Err><Button title="Try again" onPress={load} /></> : <Loading />}</View>;

  const all = data.matches;
  const list = all.filter(({ profile: p, match: m }) => m.score >= f.min && (!f.area || p.areas.includes(f.area)) && (f.housing < 0 || p.housing === f.housing));
  const shown = searchMatches(list, search);
  const searching = !!search.trim();

  const header = (
    <View>
      <H2>Your matches</H2>
      <Hint>{all.length} compatible {all.length === 1 ? 'person' : 'people'} in Bengaluru, best first.{IS_DEMO ? ' Sample profiles for this demo.' : ''}</Hint>
      <View style={ui.row}>
        {all.length ? <SearchField label="Search your matches" placeholder="Search name, area, job" value={search} onChange={setSearch} /> : null}
        <Button small kind="ghost" title={showFilters ? 'Hide filters' : 'Filters'} onPress={() => setShowFilters(!showFilters)} style={{ minHeight: 48 }} />
      </View>
      {showFilters ? (
        <View style={{ marginBottom: 10 }}>
          <Label>Minimum score</Label>
          <Chips options={MIN_SCORES} value={f.min} onChange={(v) => setF({ ...f, min: v })} />
          <Label>Area</Label>
          <Chips options={[{ label: 'Any area', value: '' }, ...Object.keys(AREAS).map((a) => ({ label: a, value: a }))]} value={f.area} onChange={(v) => setF({ ...f, area: v })} />
          <Label>Flat</Label>
          <Chips options={[{ label: 'Either', value: -1 }, ...HOUSING.map((h, i) => ({ label: h, value: i }))]} value={f.housing} onChange={(v) => setF({ ...f, housing: v })} />
        </View>
      ) : null}
      {searching && shown.length ? <Hint accessibilityLiveRegion="polite" style={{ marginTop: 10 }}>{shown.length} {shown.length === 1 ? 'person' : 'people'} found.</Hint> : null}
      <Err>{error}</Err>
      <View style={{ height: 12 }} />
    </View>
  );

  return (
    <SafeAreaView style={ui.screen} edges={[]}>
      <View style={ui.wrap}>
        <FlatList
          data={shown}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(x) => x.profile.id}
          contentContainerStyle={ui.pad}
          ListHeaderComponent={header}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
          ListEmptyComponent={
            <View>
              <Empty>{data.hidden ? 'Your profile is hidden, so matching is paused. Turn it back on from the Me tab.'
                : searching && list.length ? `No one found for "${search.trim()}". Try a name, an area like HSR, or a job like designer.`
                : all.length ? 'No one matches these filters. Try widening them.'
                : 'No matches yet. As more people join, they will show up here. Check that your dates and dealbreakers are not too strict, and invite friends who are moving too.'}</Empty>
              {data.hidden || all.length ? null : <View style={[ui.row, { justifyContent: 'center' }]}><InviteButton /></View>}
              {searching && list.length ? <View style={[ui.row, { justifyContent: 'center' }]}><Button small kind="ghost" title="Clear search" onPress={() => setSearch('')} /></View> : null}
            </View>
          }
          renderItem={({ item }) => {
            const c = conns[item.profile.id];
            return (
              <MatchCard item={item} status={c ? STATUS_TEXT[c.status] : ''} onOpen={() => router.push(`/person/${item.profile.id}`)}
                actions={<>
                  <Button small kind="ghost" title="View profile" onPress={() => router.push(`/person/${item.profile.id}`)} />
                  {!c ? <Button small kind="accent" title="Interested" busy={busyId === item.profile.id} onPress={() => interested(item.profile.id)} accessibilityLabel={`Interested in ${item.profile.name}`} /> : null}
                  {c?.status === 'incoming' ? <Button small kind="accent" title="Accept" busy={busyId === item.profile.id} onPress={() => interested(item.profile.id)} /> : null}
                </>}
              />
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
}

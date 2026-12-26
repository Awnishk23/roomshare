// Matches tab: everyone compatible with you, with search, filters, sorting and saved people.
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { FlatList, RefreshControl, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Hint, Button, Empty, Err, Loading, Label, Chips, Segmented, SearchField, PageHeading, s as ui } from '../../components/ui';
import { InviteButton } from '../../components/invite';
import { MatchCard, STATUS_TEXT } from '../../components/profile';
import { SaveButton, useSaved } from '../../components/save';
import { AREAS, BUDGETS, GENDERS, HOUSING } from '../../lib/engine';
import { countFilters, filterMatches, FOOD, MOVE_IN, NO_FILTERS, ONLY, SORTS } from '../../lib/filters';
import { searchMatches } from '../../lib/search';
import { api, IS_DEMO } from '../../data';
import { useApp } from '../../state';
import { useWide } from '../../theme';

const MIN_SCORES = [{ label: 'Any score', value: 0 }, { label: '60+', value: 60 }, { label: '70+', value: 70 }, { label: '80+', value: 80 }];

export default function Matches() {
  const { me } = useApp();
  const [data, setData] = useState(null);
  const [conns, setConns] = useState({});
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [f, setF] = useState(NO_FILTERS);
  const [search, setSearch] = useState('');
  const { saved, toggle } = useSaved(setError);
  const wide = useWide(); // two people side by side on wide screens
  const { width } = useWindowDimensions();
  const half = (Math.min(width, 1168) - 48 - 16) / 2;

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

  if (!data || !me) return <View style={[ui.wrap, { padding: 16 }]}>{error ? <><Err>{error}</Err><Button title="Try again" onPress={load} /></> : <Loading />}</View>;

  const all = data.matches;
  const list = filterMatches(all, f, me, saved);
  const savedCount = all.filter((x) => saved.includes(x.profile.id)).length;
  const on = countFilters(f);
  const clear = () => setF({ ...NO_FILTERS, saved: f.saved, sort: f.sort });
  const shown = searchMatches(list, search);
  const searching = !!search.trim();

  const header = (
    <View>
      <PageHeading picture title="Your matches" icon="users" intro={`${all.length} compatible ${all.length === 1 ? 'person' : 'people'} in Bengaluru${f.sort === 'best' ? ', best first' : ''}.${IS_DEMO ? ' Sample profiles for this demo.' : ''}`} />
      <View style={[ui.row, { marginTop: 0, marginBottom: 14 }]}>
        {all.length ? <SearchField label="Search your matches" placeholder="Search name, area, job" value={search} onChange={setSearch} /> : null}
        <Button small kind="ghost" icon="filter" title={`${showFilters ? 'Hide filters' : 'Filters and sort'}${on ? ` (${on})` : ''}`} onPress={() => setShowFilters(!showFilters)} style={{ minHeight: 48 }} />
      </View>
      {all.length ? <Segmented options={['Everyone', `Saved (${savedCount})`]} value={f.saved ? 1 : 0} onChange={(i) => setF({ ...f, saved: i === 1 })} /> : null}
      {showFilters ? (
        <View style={[ui.card, { marginTop: 14, marginBottom: 0, paddingTop: 4 }]}>
          <Label>Sort by</Label>
          <Chips options={SORTS} value={f.sort} onChange={(v) => setF({ ...f, sort: v })} />
          <Label>Only show</Label>
          <Chips multi options={ONLY} value={f.only} onChange={(v) => setF({ ...f, only: v })} />
          <Label>Price range</Label>
          <Chips options={[{ label: 'Any price', value: -1 }, ...BUDGETS.map((b, i) => ({ label: b, value: i }))]} value={f.budget} onChange={(v) => setF({ ...f, budget: v })} />
          <Label>Move-in date</Label>
          <Chips options={MOVE_IN} value={f.days} onChange={(v) => setF({ ...f, days: v })} />
          <Label>Food</Label>
          <Chips options={FOOD} value={f.food} onChange={(v) => setF({ ...f, food: v })} />
          <Label>Gender</Label>
          <Chips options={[{ label: 'Anyone', value: -1 }, ...GENDERS.map((g, i) => ({ label: g, value: i }))]} value={f.gender} onChange={(v) => setF({ ...f, gender: v })} />
          <Label>Minimum score</Label>
          <Chips options={MIN_SCORES} value={f.min} onChange={(v) => setF({ ...f, min: v })} />
          <Label>Area</Label>
          <Chips options={[{ label: 'Any area', value: '' }, ...Object.keys(AREAS).map((a) => ({ label: a, value: a }))]} value={f.area} onChange={(v) => setF({ ...f, area: v })} />
          <Label>Flat</Label>
          <Chips options={[{ label: 'Either', value: -1 }, ...HOUSING.map((h, i) => ({ label: h, value: i }))]} value={f.housing} onChange={(v) => setF({ ...f, housing: v })} />
          {on ? <View style={ui.row}><Button small kind="ghost" icon="close" title="Clear filters" onPress={clear} /></View> : null}
        </View>
      ) : null}
      {(searching || on) && shown.length ? <Hint accessibilityLiveRegion="polite" style={{ marginTop: 10 }}>{shown.length} {shown.length === 1 ? 'person' : 'people'} found.</Hint> : null}
      <Err>{error}</Err>
      <View style={{ height: 12 }} />
    </View>
  );

  return (
    <SafeAreaView style={ui.screen} edges={[]}>
      <FlatList
        key={wide ? 'wide' : 'phone'}
        numColumns={wide ? 2 : 1}
        columnWrapperStyle={wide ? { gap: 16 } : undefined}
        data={shown}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(x) => x.profile.id}
        contentContainerStyle={[ui.pad, ui.center, { maxWidth: wide ? 1168 : 720 }, wide && ui.padWide]}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListEmptyComponent={
          <View>
            <Empty icon={searching ? 'search' : 'users'}>{data.hidden ? 'Your profile is hidden, so matching is paused. Turn it back on from the Me tab.'
              : searching && list.length ? `No one found for "${search.trim()}". Try a name, an area like HSR, or a job like designer.`
              : f.saved && !savedCount ? 'You have not saved anyone yet. Tap the bookmark on a person to keep them here.'
              : all.length ? 'No one matches these filters. Try widening them.'
              : 'No matches yet. As more people join, they will show up here. Check that your dates and dealbreakers are not too strict, and invite friends who are moving too.'}</Empty>
            {data.hidden || all.length ? null : <View style={[ui.row, { justifyContent: 'center' }]}><InviteButton /></View>}
            {searching && list.length ? <View style={[ui.row, { justifyContent: 'center' }]}><Button small kind="ghost" title="Clear search" onPress={() => setSearch('')} /></View> : null}
            {on && !list.length ? <View style={[ui.row, { justifyContent: 'center' }]}><Button small kind="ghost" title="Clear filters" onPress={clear} /></View> : null}
          </View>
        }
        renderItem={({ item }) => {
          const c = conns[item.profile.id];
          return (
            <MatchCard item={item} style={wide && { width: half, marginBottom: 16 }} status={c ? STATUS_TEXT[c.status] : ''} onOpen={() => router.push(`/person/${item.profile.id}`)}
              actions={<>
                <Button small kind="ghost" title="View profile" style={{ flexGrow: 1 }} onPress={() => router.push(`/person/${item.profile.id}`)} />
                {!c ? <Button small kind="accent" icon="send" title="Interested" style={{ flexGrow: 1 }} busy={busyId === item.profile.id} onPress={() => interested(item.profile.id)} accessibilityLabel={`Interested in ${item.profile.name}`} /> : null}
                {c?.status === 'incoming' ? <Button small kind="accent" icon="check" title="Accept" style={{ flexGrow: 1 }} busy={busyId === item.profile.id} onPress={() => interested(item.profile.id)} /> : null}
                <SaveButton compact name={item.profile.name} on={saved.includes(item.profile.id)} onPress={() => toggle(item.profile.id)} />
              </>}
            />
            );
          }}
        />
    </SafeAreaView>
  );
}

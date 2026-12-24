// App-wide state: your saved profile ("me") and the profile you are filling in
// during sign-up or editing ("draft").
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './data';
import { blankProfile } from './data/profile';

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const [me, setMe] = useState(null);
  const [signedIn, setSignedIn] = useState(null); // null until we know
  const [draft, setDraft] = useState(blankProfile());
  const [editing, setEditing] = useState(false); // true when editing from the Me tab

  const [loginEmail, setLoginEmail] = useState(''); // carries a typed email between Sign in and Sign up

  const reloadMe = useCallback(async () => {
    const m = await api.getMe();
    setMe(m);
    return m;
  }, []);

  useEffect(() => api.subscribeSignedIn(setSignedIn), []);

  // Load your profile once at start (also covers opening a deep link directly).
  useEffect(() => { reloadMe().catch(() => {}); }, [reloadMe]);

  // Counts for the red dots on Requests and Chats, kept up to date while you are signed in.
  const [badges, setBadges] = useState({});
  const member = !!(signedIn && me);
  useEffect(() => {
    if (!member) { setBadges({}); return undefined; }
    let live = true;
    const refresh = () => api.getConnections().then((cs) => {
      if (!live) return;
      setBadges({
        requests: cs.filter((c) => c.status === 'incoming').length,
        chats: cs.filter((c) => c.status === 'accepted' && c.unread).length,
      });
    }).catch(() => {});
    refresh();
    const stop = api.subscribeConnections(refresh);
    return () => { live = false; stop(); };
  }, [member]);

  const startEditing = useCallback((m) => { setDraft(JSON.parse(JSON.stringify(m))); setEditing(true); }, []);
  const startSignup = useCallback(() => { setDraft(blankProfile()); setEditing(false); }, []);
  const updateDraft = useCallback((patch) => setDraft((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) })), []);

  const value = useMemo(() => ({ me, signedIn, badges, setMe, reloadMe, draft, updateDraft, editing, startEditing, startSignup, loginEmail, setLoginEmail }),
    [me, signedIn, badges, reloadMe, draft, updateDraft, editing, startEditing, startSignup, loginEmail]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);

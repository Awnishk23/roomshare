// Counts down seconds, for "Send a new code (12)".
import { useCallback, useEffect, useState } from 'react';

export function useCountdown() {
  const [until, setUntil] = useState(0);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!until) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(s);
      if (!s) setUntil(0);
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [until]);
  const start = useCallback((seconds) => { setLeft(seconds); setUntil(Date.now() + seconds * 1000); }, []);
  return [left, start];
}

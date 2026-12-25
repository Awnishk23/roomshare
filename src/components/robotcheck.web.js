// The robot check on the email code screen, for the website. See robotcheck.js.
import { useEffect, useRef } from 'react';
import { ROBOT_KEY } from '../data/config';

export function RobotCheck({ onToken }) {
  const frame = useRef(null);
  const tell = useRef(onToken);
  useEffect(() => { tell.current = onToken; });
  useEffect(() => {
    const onMessage = (e) => {
      if (e.source !== frame.current?.contentWindow) return; // only from the check itself
      try { const m = JSON.parse(e.data); if (typeof m.robotToken === 'string') tell.current(m.robotToken); } catch {}
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return <iframe ref={frame} title="Robot check" src={`/robot-check.html?key=${ROBOT_KEY}`} style={{ border: 0, width: '100%', height: 65, marginTop: 16 }} />;
}

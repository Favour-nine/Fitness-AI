import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { CUES, demoUrl } from '../data/exercises';
import { figFor } from '../figures/render';
import { clamp, n0 } from '../lib/util';
import type { PlannedItem } from '../lib/types';
import { useApp, useUI } from '../store/useApp';
import { Figure } from './Figure';

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
);
const NAV = [
  ['/', 'Today', 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  ['/train', 'Train', 'M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11'],
  ['/fuel', 'Fuel', 'M3 12h18a9 8 0 0 1-18 0zM9 3.5c-1 1.5 1 2.5 0 4.5M14 3.5c-1 1.5 1 2.5 0 4.5'],
  ['/progress', 'Progress', 'M5 20v-7M11 20V5M17 20v-10M2 20.5h20'],
  ['/coach', 'Coach', 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5'],
] as const;

export function Header() {
  const name = useApp((s) => s.data.profile?.name || '?');
  return (
    <header className="top">
      <span className="brand">FitCoach <b>AI</b></span>
      <Link className="avatar" to="/settings" aria-label="Profile and settings">{name.trim().charAt(0).toUpperCase() || '?'}</Link>
    </header>
  );
}

export function BottomNav() {
  return (
    <nav className="nav" aria-label="Main">
      <div>
        {NAV.map(([to, label, d]) => (
          <NavLink key={to} to={to} end={to === '/'}>
            {icon(d)}<span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function Toast() {
  const { toast, clearToast } = useUI();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(clearToast, toast.undo ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [toast, clearToast]);
  if (!toast) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{toast.msg}</span>
      {toast.undo && <button onClick={() => { toast.undo!(); clearToast(); }}>Undo</button>}
    </div>
  );
}

export function RestTimer() {
  const { restUntil, stopRest } = useUI();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!restUntil) return;
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, [restUntil]);
  useEffect(() => {
    if (restUntil && now >= restUntil) {
      stopRest();
      try { navigator.vibrate?.(200); } catch { /* not supported */ }
    }
  }, [now, restUntil, stopRest]);
  if (!restUntil || now >= restUntil) return null;
  const left = Math.ceil((restUntil - now) / 1000);
  return (
    <div className="rest" role="timer" aria-live="off">
      <span>Rest</span>
      <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b>
      <button className="btn sm ghost" onClick={stopRest}>Skip</button>
    </div>
  );
}

export function Ring({ frac, children }: { frac: number; children: ReactNode }) {
  const c = 2 * Math.PI * 44, off = c * (1 - clamp(frac, 0, 1));
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="none" stroke="#ffffff26" strokeWidth="10" />
        <circle className="ring-p" cx="50" cy="50" r="44" fill="none" stroke="#ff5a26" strokeWidth="10" strokeLinecap="round" strokeDasharray={c.toFixed(1)} strokeDashoffset={off.toFixed(1)} />
      </svg>
      <span>{children}</span>
    </div>
  );
}

export function MacroRow({ name, got, target, unit }: { name: string; got: number; target: number; unit: string }) {
  return (
    <div className="mac">
      <span>{name}</span>
      <div className="bar" role="img" aria-label={`${got} of ${target} ${unit}`}>
        <i style={{ width: `${clamp(target ? (got / target) * 100 : 0, 0, 100)}%` }} />
      </div>
      <b>{n0(got)} / {n0(target)} {unit}</b>
    </div>
  );
}

/** Illustration, form cues and a video link for an exercise. */
export function HowTo({ item }: { item: Pick<PlannedItem, 'id' | 'name' | 'kind'> }) {
  const fig = figFor(item), cues = CUES[item.id];
  if (!fig && !cues) return null;
  return (
    <div className="how">
      <Figure fig={fig} label={item.name} />
      <div>
        {cues && <ol className="cues">{cues.map((c) => <li key={c}>{c}</li>)}</ol>}
        <a className="demo" href={demoUrl(item.name)} target="_blank" rel="noopener noreferrer">Watch a video demo ↗</a>
      </div>
    </div>
  );
}

/** Radio or checkbox option card. */
export function Opt({ type, name, value, label, small, checked, onChange }: {
  type: 'radio' | 'checkbox'; name: string; value: string; label: string; small?: string; checked: boolean; onChange: () => void;
}) {
  return (
    <label>
      <input type={type} name={name} value={value} checked={checked} onChange={onChange} />
      {label}
      {small && <small>{small}</small>}
    </label>
  );
}

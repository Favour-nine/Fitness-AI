import type { Profile } from './types';

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/* ---------- Dates: plain YYYY-MM-DD strings in local time ---------- */
export const iso = (d: Date | number) => {
  const z = new Date(d);
  return `${z.getFullYear()}-${String(z.getMonth() + 1).padStart(2, '0')}-${String(z.getDate()).padStart(2, '0')}`;
};
export const D = (s: string) => new Date(s + 'T12:00:00');
export const addDays = (s: string, n: number) => {
  const d = D(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
/** Monday = 0 … Sunday = 6 */
export const dow = (s: string) => (D(s).getDay() + 6) % 7;
export const wkStart = (s: string) => addDays(s, -dow(s));
export const today = () => iso(new Date());
export const daysBetween = (a: string, b: string) => Math.round((D(b).getTime() - D(a).getTime()) / 864e5);
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const fmtDate = (s: string) => D(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/* ---------- Seeded randomness, so a day's plan is stable ---------- */
function hash(str: string) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}
export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = <T,>(arr: T[], r: () => number) => arr[Math.floor(r() * arr.length)];
export function shuffle<T>(arr: T[], r: () => number) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- Units: everything is stored metric and converted for display ---------- */
export function units(p: Pick<Profile, 'units'> | null) {
  const imp = p?.units === 'imp';
  const WU = imp ? 'lb' : 'kg';
  const DU = imp ? 'mi' : 'km';
  const toU = (kg: number) => (imp ? kg * 2.20462 : kg);
  const fromU = (v: number) => (imp ? v / 2.20462 : v);
  const toD = (km: number) => (imp ? km * 0.621371 : km);
  const fromD = (v: number) => (imp ? v / 0.621371 : v);
  const nW = (kg: number) => Math.round(toU(kg) * 2) / 2;
  const fmtW = (kg: number) => `${nW(kg)} ${WU}`;
  return { imp, WU, DU, toU, fromU, toD, fromD, nW, fmtW };
}
export type Units = ReturnType<typeof units>;

export const n0 = (x: number) => Math.round(x).toLocaleString('en-GB');
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

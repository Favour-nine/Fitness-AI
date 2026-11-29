import { FIGS, FIGMAP } from './poses';
import { solve, sg, type Pt, type Skeleton } from './geometry';
import type { PlannedItem } from '../lib/types';

const ACC = '#ff5a26';
const TRANSITION = 1.15, HOLD = 0.45;

/** Which figure illustrates a planned item. */
export const figFor = (m: Pick<PlannedItem, 'id' | 'name' | 'kind'>): string | undefined =>
  m.kind === 'cardio'
    ? /run/i.test(m.name) ? 'run' : /bike|cycl/i.test(m.name) ? 'bike' : /rower/i.test(m.name) ? 'rower' : 'walk'
    : FIGMAP[m.id];

export const hasFigure = (key?: string) => !!key && !!FIGS[key];

/**
 * SVG markup (viewBox 0 0 200 150) for a figure at a time in seconds,
 * or its end pose when time is null. Output contains only numbers from the pose data.
 */
export function figureMarkup(key: string, time: number | null): string {
  const A = FIGS[key];
  if (!A) return '';
  const K = A.k, n = K.length;
  let q: number[];
  if (time == null) q = K[Math.min(1, n - 1)];
  else {
    const per = TRANSITION + HOLD, c = time % (per * n), i = Math.floor(c / per);
    const f = Math.min(1, (c - i * per) / TRANSITION);
    const e = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2;
    const a = K[i], b = K[(i + 1) % n];
    q = a.map((v, j) => v + (b[j] - v) * e);
  }
  const P = solve(q);
  const an = P[A.an as keyof Skeleton];
  let dx: number, dy: number;
  if (A.fy != null) { dx = A.ax - an[0]; dy = A.fy - an[1]; }
  else {
    const pts = [P.n, P.e1, P.w1, P.e2, P.w2, P.p, P.k1, P.a1, P.k2, P.a2, P.f1, P.f2];
    const low = Math.max(...pts.map((p) => p[1]), P.h[1] + 7);
    dx = A.ax - an[0];
    dy = 137 - low - q[11];
  }
  dx += q[12];
  const T = (p: Pt): Pt => [+(p[0] + dx).toFixed(1), +(p[1] + dy).toFixed(1)];
  for (const k in P) P[k as keyof Skeleton] = T(P[k as keyof Skeleton]);
  const pl = (...ps: Pt[]) => `<polyline points="${ps.map((p) => p.join(',')).join(' ')}"/>`;

  let st = '';
  for (const s of A.st || []) {
    if (s[0] === 'rect') st += `<rect x="${s[1]}" y="${s[2]}" width="${s[3]}" height="${s[4]}" rx="1.5" class="fig-prop"/>`;
    else if (s[0] === 'line') st += `<line x1="${s[1]}" y1="${s[2]}" x2="${s[3]}" y2="${s[4]}" class="fig-line"/>`;
    else st += `<circle cx="${s[1]}" cy="${s[2]}" r="${s[3]}" class="fig-line" fill="none"/>`;
  }

  const db = (p: Pt, o: number) =>
    `<g opacity="${o}"><line x1="${p[0] - 7}" y1="${p[1]}" x2="${p[0] + 7}" y2="${p[1]}" stroke="${ACC}" stroke-width="3"/><rect x="${p[0] - 9}" y="${p[1] - 5}" width="5" height="10" rx="1" fill="${ACC}"/><rect x="${p[0] + 4}" y="${p[1] - 5}" width="5" height="10" rx="1" fill="${ACC}"/></g>`;
  let front = '', back = '';
  for (const r of A.pr || []) {
    const t = Array.isArray(r) ? r[0] : r;
    const w = P.w1;
    if (t === 'db') { back += db(P.w2, 0.55); front += db(w, 1); }
    else if (t === 'db1') front += `<line x1="${w[0]}" y1="${w[1] - 7}" x2="${w[0]}" y2="${w[1] + 7}" stroke="${ACC}" stroke-width="3"/><rect x="${w[0] - 5}" y="${w[1] - 10}" width="10" height="5" rx="1" fill="${ACC}"/><rect x="${w[0] - 5}" y="${w[1] + 5}" width="10" height="5" rx="1" fill="${ACC}"/>`;
    else if (t === 'kb') front += `<circle cx="${w[0]}" cy="${w[1] + 8}" r="7" fill="${ACC}"/><path d="M${w[0] - 4} ${w[1] + 3} Q${w[0]} ${w[1] - 4} ${w[0] + 4} ${w[1] + 3}" fill="none" stroke="${ACC}" stroke-width="2.5"/>`;
    else if (t === 'bb') front += `<circle cx="${w[0]}" cy="${w[1]}" r="11" fill="${ACC}" opacity=".9"/><circle cx="${w[0]}" cy="${w[1]}" r="2.5" class="fig-dot"/>`;
    else if (t === 'bbhip') front += `<circle cx="${P.p[0]}" cy="${P.p[1] - 6}" r="11" fill="${ACC}" opacity=".9"/>`;
    else if (t === 'band' && Array.isArray(r)) back += `<line x1="${r[1]}" y1="${r[2]}" x2="${w[0]}" y2="${w[1]}" stroke="${ACC}" stroke-width="2.5"/><circle cx="${r[1]}" cy="${r[2]}" r="3" fill="${ACC}"/>`;
    else if (t === 'bandf') back += `<line x1="${P.f1[0]}" y1="${P.f1[1]}" x2="${w[0]}" y2="${w[1]}" stroke="${ACC}" stroke-width="2.5"/>`;
    else if (t === 'bandn') back += `<line x1="${P.a1[0]}" y1="${P.a1[1]}" x2="${P.n[0]}" y2="${P.n[1]}" stroke="${ACC}" stroke-width="2.5"/>`;
    else if (t === 'cable' && Array.isArray(r)) back += `<line x1="${r[1]}" y1="${r[2]}" x2="${w[0]}" y2="${w[1]}" class="fig-cable"/><circle cx="${r[1]}" cy="${r[2]}" r="4" class="fig-dot"/>`;
    else if (t === 'lm' && Array.isArray(r)) front += `<line x1="${r[1]}" y1="${r[2]}" x2="${w[0]}" y2="${w[1]}" stroke="${ACC}" stroke-width="4" stroke-linecap="round"/>`;
    else if (t === 'plate') {
      const o = sg([0, 0], q[6] - 90, 11);
      front += `<line x1="${(P.f1[0] - o[0]).toFixed(1)}" y1="${(P.f1[1] - o[1]).toFixed(1)}" x2="${(P.f1[0] + o[0]).toFixed(1)}" y2="${(P.f1[1] + o[1]).toFixed(1)}" stroke="${ACC}" stroke-width="5" stroke-linecap="round"/>`;
    }
  }
  const far = A.front ? 'fig-near' : 'fig-far';
  return `<line x1="4" y1="139.5" x2="196" y2="139.5" class="fig-floor"/>${st}${back}<g class="${far}">${pl(P.n, P.e2, P.w2)}${pl(P.p, P.k2, P.a2, P.f2)}</g><g class="fig-near">${pl(P.p, P.k1, P.a1, P.f1)}${pl(P.p, P.n)}${pl(P.n, P.e1, P.w1)}</g><circle cx="${P.h[0]}" cy="${P.h[1]}" r="7.5" class="fig-head"/>${front}`;
}

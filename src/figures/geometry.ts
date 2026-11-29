/** A figure definition: keyframes of segment angles plus how to place the body and draw props. */
export interface FigDef {
  /** body point kept in place: p hip, n neck, w1 near wrist, e1 near elbow, k1 near knee, a1 near ankle */
  an: string;
  ax: number;
  /** if set, the anchor is pinned at this y; otherwise the lowest point sits on the floor */
  fy?: number;
  /** front view: both sides drawn in the same colour */
  front?: number;
  /** props drawn with the body: 'db', 'db1', 'kb', 'bb', 'bbhip', 'plate', 'bandf', 'bandn', or [type, x, y] for 'band' | 'cable' | 'lm' */
  pr?: (string | (string | number)[])[];
  /** static scenery: ['rect', x, y, w, h] | ['line', x1, y1, x2, y2] | ['circ', x, y, r] */
  st?: (string | number)[][];
  k: number[][];
}

export const LEN = { t: 40, n: 11, ua: 21, fa: 19, th: 25, sh: 25, ft: 8 };
export type Pt = [number, number];
export const rad = (a: number) => (a * Math.PI) / 180;
/** Point at distance l from p in direction a (degrees; 0 = down, 90 = forward, 180 = up). */
export const sg = (p: Pt, a: number, l: number): Pt => [p[0] + l * Math.sin(rad(a)), p[1] + l * Math.cos(rad(a))];
export const ang = (x: number, y: number) => (Math.atan2(x, y) * 180) / Math.PI;

/** Keyframe helper: pads optional toe angles (default 90), lift and x-shift. */
export const F = (...a: number[]) => {
  const d = [90, 90, 0, 0];
  while (a.length < 13) a.push(d[a.length - 9]);
  return a;
};

/** Two-segment inverse kinematics: thigh and shin angles that put the ankle at (tx, ty) from the hip. */
export function legIK(tx: number, ty: number, bend: number): [number, number] {
  const d = Math.min(Math.hypot(tx, ty), 49.6), b = ang(tx, ty);
  const al = (Math.acos((LEN.th * LEN.th + d * d - LEN.sh * LEN.sh) / (2 * LEN.th * d)) * 180) / Math.PI;
  const th = b + bend * al, k = sg([0, 0], th, LEN.th);
  return [th, ang(tx - k[0], ty - k[1])];
}

export const CHAIR = (x: number): (string | number)[][] => [['rect', x - 15, 115, 32, 4], ['rect', x - 19, 74, 4, 64], ['rect', x + 13, 119, 4, 19]];
export const BENCH = (x: number, y: number, w: number): (string | number)[][] => [
  ['rect', x, y, w, 6], ['rect', x + 5, y + 6, 4, 138 - y - 6], ['rect', x + w - 9, y + 6, 4, 138 - y - 6],
];

export type Skeleton = Record<'p' | 'n' | 'h' | 'e1' | 'w1' | 'e2' | 'w2' | 'k1' | 'a1' | 'k2' | 'a2' | 'f1' | 'f2', Pt>;

export function solve(q: number[]): Skeleton {
  const p: Pt = [0, 0], n = sg(p, q[0], LEN.t), h = sg(n, q[0], LEN.n);
  const e1 = sg(n, q[1], LEN.ua), w1 = sg(e1, q[2], LEN.fa), e2 = sg(n, q[3], LEN.ua), w2 = sg(e2, q[4], LEN.fa);
  const k1 = sg(p, q[5], LEN.th), a1 = sg(k1, q[6], LEN.sh), k2 = sg(p, q[7], LEN.th), a2 = sg(k2, q[8], LEN.sh);
  const f1 = sg(a1, q[6] + q[9], LEN.ft), f2 = sg(a2, q[8] + q[10], LEN.ft);
  return { p, n, h, e1, w1, e2, w2, k1, a1, k2, a2, f1, f2 };
}

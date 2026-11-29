import { EX, WARM, COOL, MOB } from '../data/exercises';
import { TEMPLATES, DAYMAP, TYPES, SLOTS, ACFOR, FALL, RX, FOCUS } from '../data/plans';
import type { Exercise, Pattern, PlannedItem, Ready, Workout } from '../lib/types';
import { addDays, clamp, D, dow, pick, rng, shuffle, units, wkStart } from '../lib/util';

const LEVEL = { beginner: 1, intermediate: 2, advanced: 3 } as const;

/** Has the user got the kit for this exercise? Gyms are assumed to have everything. */
export function eqOK(S: Ready, e: Exercise) {
  const p = S.profile;
  const have = p.loc === 'gym' ? 'ndbkrpme' : 'n' + (p.eq || '');
  return e.eq.split('|').some((g) => [...g].every((c) => have.includes(c)));
}

/** Leave out anything that loads an injured joint; jumping is out for knee, ankle or hip problems. */
export function injOK(S: Ready, st: string) {
  const inj = S.profile.inj || '';
  if ([...st].some((c) => inj.includes(c))) return false;
  if (st.includes('J') && /[KAH]/.test(inj)) return false;
  return true;
}

export const weekIdx = (S: Ready, date: string) =>
  Math.max(0, Math.round((D(wkStart(date)).getTime() - D(wkStart(S.profile.start)).getTime()) / (7 * 864e5)));

export function plannedType(S: Ready, date: string): string {
  if (S.override[date]) return S.override[date];
  const n = clamp(+S.profile.days || 3, 1, 7);
  const goal = S.profile.goal === 'weight' ? 'fat' : S.profile.goal;
  const tpl = TEMPLATES[goal][n - 1].split(' ');
  const i = DAYMAP[n - 1].indexOf(dow(date));
  return i >= 0 ? tpl[i] : dow(date) === 6 ? 'recovery' : 'rest';
}

export const logsOn = (S: Ready, d: string) => S.logs.filter((l) => l.date === d);

export function readiness(S: Ready, date: string) {
  const c = S.checkin[date];
  if (!c || !c.sleep || !c.energy || !c.sore) return null;
  return { ...c, score: c.sleep + c.energy + (6 - c.sore) };
}

function cardioMode(S: Ready) {
  const p = S.profile, inj = p.inj || '', low = /[KA]/.test(inj), hasM = p.loc === 'gym' || (p.eq || '').includes('m');
  if (p.loc === 'outdoors') return low ? 'Brisk walk or easy cycle' : p.exp === 'beginner' ? 'Run/walk intervals' : 'Run';
  if (hasM) return /B/.test(inj) ? 'Exercise bike' : p.exp === 'beginner' ? 'Incline treadmill walk' : 'Treadmill, bike or rower';
  return 'Brisk walk outside, or low-impact cardio at home';
}

function cardioIndex(S: Ready, date: string) {
  const ws = wkStart(date);
  let n = 0, total = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i);
    if (plannedType(S, d) === 'cardio') {
      if (d < date) n++;
      total++;
    }
  }
  return { n, total };
}

function rxFor(S: Ready, pat: Pattern, ex: Exercise) {
  const p = S.profile;
  const r = RX[p.goal] || RX.general;
  const acc = pat === 'co' || pat === 'ac' || (pat === 'lu' && p.goal === 'strength');
  let [s, lo, hi, rest] = acc ? r.a : r.m;
  if (ex.hold) {
    lo = p.exp === 'beginner' ? 20 : 30;
    hi = p.goal === 'endurance' ? 60 : 45;
    if (ex.id === 'fc') { lo = 30; hi = 40; }
  }
  return { s, lo, hi, rest };
}

function suggest(S: Ready, ex: Exercise, hi: number, deload: boolean): { w: number; txt: string } {
  const u = units(S.profile);
  const pr = S.prog[ex.id];
  const weighted = /[dbkm]/.test(ex.eq);
  if (ex.hold) return { w: 0, txt: pr?.last ? `Last time: ${pr.last.join(', ')} s. Hold steady; stop before your form breaks.` : 'Brace your trunk and breathe slowly throughout.' };
  if (weighted && pr?.w) {
    const w = deload ? pr.w * 0.85 : pr.w;
    return { w, txt: `Last: ${u.fmtW(pr.w)} × ${pr.last.join(', ')}. Today: ${u.fmtW(w)}${deload ? ' (deload)' : ''}.` };
  }
  if (weighted) return { w: 0, txt: `Pick a weight you could lift for 2–3 more reps than ${hi}. The app will adjust it from your log.` };
  return { w: 0, txt: pr?.last ? `Last: ${pr.last.join(', ')} reps. Aim for ${hi} on every set.` : 'Control the lowering for 2–3 seconds.' };
}

const blankItem = (o: Partial<PlannedItem> & Pick<PlannedItem, 'id' | 'name' | 'kind'>): PlannedItem => ({
  sets: 1, lo: 0, hi: 0, rest: 0, hold: false, weighted: false, repsTxt: '', restTxt: '', sugg: '', w: 0, ...o,
});

/** Builds the session for a date. Deterministic: the same inputs always give the same plan. */
export function buildWorkout(S: Ready, date: string, type: string): Workout {
  const p = S.profile, info = TYPES[type] || TYPES.rest, kind = info[1];
  const wk = weekIdx(S, date), blk = Math.floor(wk / 4), rd = readiness(S, date);
  const deload = wk % 4 === 3 && kind === 'str';
  const r = rng(date + type);
  const W: Workout = { date, type, kind, title: info[0], warm: [], main: [], cool: [], notes: [], dur: +p.dur || 45, deload };
  const safeMoves = (list: [string, string][]) => list.filter(([, st]) => injOK(S, st)).map(([n]) => n);
  const lighter = !!rd && rd.score <= 9 && rd.score > 6;
  const maxLv = LEVEL[p.exp] || 1;

  if (kind === 'str') {
    W.title += ' · ' + FOCUS[p.goal];
    W.warm = shuffle(safeMoves(WARM), rng('w' + date)).slice(0, 5);
    W.cool = shuffle(safeMoves(COOL), rng('c' + date)).slice(0, 4);
    const budget = W.dur - (W.dur <= 30 ? 8 : 12);
    let used = 0;
    const seen = new Set<string>();
    SLOTS[type].split(' ').forEach((slot, si) => {
      const pat = slot as Pattern;
      if (used >= budget && W.main.length >= 3) return;
      const pool = (pt: Pattern) =>
        EX.filter((e) => e.pat === pt && !seen.has(e.id) && e.lv <= maxLv && eqOK(S, e) && injOK(S, e.st) &&
          (pt !== 'ac' || !ACFOR[type] || ACFOR[type].includes(e.id)) && (pt !== 'ac' || !!ACFOR[type] || e.id !== 'calf'));
      let c = pool(pat);
      if (!c.length && FALL[pat]) c = pool(FALL[pat]);
      if (!c.length) return;
      c.sort((a, b) => b.lv - a.lv);
      const top = c.filter((e) => e.lv >= c[0].lv - 1);
      const ex = pick(top, rng(type + si + 'b' + blk)); // same exercise for a 4-week block, so progress is trackable
      seen.add(ex.id);
      const x = rxFor(S, ex.pat === 'ca' ? 'co' : pat, ex);
      let s = Math.round(x.s * (S.volF || 1));
      if (p.exp === 'beginner') s = Math.min(s, 3);
      if (deload) s = Math.max(2, Math.round(s * 0.6));
      if (lighter) s = Math.max(2, s - 1);
      s = clamp(s, 2, 6);
      const pr = S.prog[ex.id];
      const weighted = /[dbkm]/.test(ex.eq);
      let hi = x.hi;
      if (!weighted && !ex.hold && pr?.reps && pr.reps > hi) hi = Math.min(pr.reps, 30);
      const sg = suggest(S, ex, hi, deload);
      W.main.push({
        id: ex.id, name: ex.name, kind: 'set', sets: s, lo: x.lo, hi, rest: x.rest, hold: ex.hold, weighted,
        sugg: sg.txt, w: sg.w,
        repsTxt: ex.hold ? `${x.lo}–${hi} s` : `${x.lo}–${hi}`,
        restTxt: x.rest >= 120 ? x.rest / 60 + ' min' : x.rest + ' s',
      });
      used += (s * (ex.hold ? (x.lo + hi) / 2 : ((x.lo + hi) / 2) * 3.5) + s * x.rest) / 60 + 0.7;
    });
    W.dur = Math.round((W.dur <= 30 ? 8 : 12) + used);
    if (deload) W.notes.push('Deload week: fewer sets and lighter loads so you recover and come back stronger.');
  } else if (kind === 'hiit') {
    const work = { beginner: 30, intermediate: 40, advanced: 45 }[p.exp] || 30, rest = 60 - work;
    const pool = EX.filter((e) => e.pat === 'ca' && e.lv <= maxLv && eqOK(S, e) && injOK(S, e.st));
    const moves = shuffle(pool, r).slice(0, 5);
    const circ = (moves.length * (work + rest)) / 60;
    const rounds = clamp(Math.floor((W.dur - 10) / (circ + 1)), 2, 6);
    W.warm = safeMoves(WARM).slice(0, 5);
    W.cool = safeMoves(COOL).slice(0, 4);
    W.main = moves.map((e) => blankItem({
      id: e.id, name: e.name, kind: 'set', sets: rounds, lo: work, hi: work, rest, hold: true,
      repsTxt: work + ' s', restTxt: rest + ' s', sugg: 'Work hard but keep your form clean. Rest 1 min between rounds.',
    }));
    W.dur = Math.round(10 + rounds * (circ + 1));
    W.notes.push(`${rounds} rounds of ${moves.length} moves: ${work} s on, ${rest} s off.`);
    if (/[KAH]/.test(p.inj || '')) W.notes.push('Jumping moves are left out because of the joint you noted.');
  } else if (kind === 'cardio') {
    const { n, total } = cardioIndex(S, date);
    const long = p.goal === 'endurance' && total > 1 && n === total - 1;
    const tempo = !long && n % 2 === 1;
    const mins = long ? W.dur + 15 : W.dur - 10;
    const style = long
      ? 'Long, easy effort: you should be able to chat (effort 4–5 out of 10).'
      : tempo
        ? p.exp === 'beginner' ? 'Intervals: 6 × 1 min brisk, 2 min easy between.' : 'Intervals: 5 × 3 min comfortably hard (effort 7–8), 2 min easy between.'
        : 'Steady zone 2: conversational pace (effort 4–5 out of 10).';
    W.title = (long ? 'Long ' : tempo ? 'Interval ' : 'Steady ') + 'cardio';
    W.warm = ['5 min easy pace, building gradually', 'Leg swings and ankle circles'];
    W.cool = ['5 min easy pace', ...safeMoves(COOL).slice(0, 3)];
    W.main = [blankItem({ id: 'cardio', name: cardioMode(S), kind: 'cardio', target: mins, sugg: style, repsTxt: mins + ' min' })];
    W.dur = mins + 10;
  } else if (kind === 'mob' || kind === 'rec') {
    const flow = shuffle(safeMoves(MOB), r).slice(0, kind === 'mob' ? 9 : 6);
    if (kind === 'rec') {
      W.main = [blankItem({ id: 'walk', name: 'Easy walk or gentle cycle', kind: 'cardio', target: 20, sugg: 'Light effort (3 out of 10). Fresh air helps.', repsTxt: '20 min' })];
      W.cool = flow;
      W.dur = 35;
      W.notes.push('Recovery helps your muscles adapt. Keep it light.');
    } else {
      W.main = flow.map((n, i) => blankItem({ id: 'mob' + i, name: n, kind: 'check', repsTxt: '45 s × 2' }));
      W.dur = Math.min(W.dur, 25);
      W.notes.push('Move slowly through each position, 2 rounds of 45 s each. Never stretch into pain.');
    }
  } else {
    W.notes.push('Rest is part of the plan. A 20–30 minute walk and a few stretches will help you recover.');
    W.dur = 0;
  }
  if (lighter && kind !== 'rest') W.notes.push('Lighter today: one set fewer per exercise, based on your check-in.');
  return W;
}

export function recoveryAdvice(S: Ready, date: string): string | null {
  const hardKinds = ['str', 'hiit', 'cardio'];
  const recent = S.logs.filter((l) => l.rpe && l.date <= date && hardKinds.includes((TYPES[l.type] || [])[1])).slice(-3);
  const avg = recent.length === 3 ? recent.reduce((a, l) => a + l.rpe, 0) / 3 : 0;
  let run = 0;
  for (let i = 1; i <= 7; i++) {
    const d = addDays(date, -i);
    if (S.logs.some((l) => l.date === d && !['mob', 'rec'].includes((TYPES[l.type] || [])[1]))) run++;
    else break;
  }
  const rd = readiness(S, date);
  if (rd && rd.score <= 6) return 'Your check-in shows poor sleep, low energy or high soreness.';
  if (avg >= 8.5) return `Your last three sessions felt very hard (average effort ${avg.toFixed(1)} out of 10).`;
  if (run >= 5) return `You've trained ${run} days in a row.`;
  return null;
}

/** Rough MET-based calorie estimate. */
export function estKcal(S: Ready, kind: string, mode: string, min: number) {
  const met = kind === 'str' ? 5 : kind === 'hiit' ? 8 : kind === 'cardio' ? (/Run/.test(mode) ? 9 : /walk/i.test(mode) ? 4.5 : 7) : kind === 'other' ? 5 : 2.8;
  return Math.round((met * S.profile.kg * min) / 60);
}

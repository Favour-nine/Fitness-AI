import { EXI } from '../data/exercises';
import type { ExerciseLog, Ready, WorkoutLog } from '../lib/types';
import { addDays, clamp, today, units, uid, wkStart } from '../lib/util';
import { buildWorkout, estKcal, logsOn, plannedType } from './training';

export interface Best { name: string; e1: number; w: number; r: number; d: string }

/** Best set per exercise. e1 is the Epley estimated one-rep max (0 for bodyweight moves). */
export function bests(logs: WorkoutLog[]) {
  const b: Record<string, Best> = {};
  for (const l of logs)
    for (const e of l.ex || [])
      for (const s of e.sets) {
        const o = b[e.id] || (b[e.id] = { name: e.name, e1: 0, w: 0, r: 0, d: l.date });
        if (s.w > 0) {
          const v = s.w * (1 + s.r / 30);
          if (v > o.e1) Object.assign(o, { e1: v, w: s.w, r: s.r, d: l.date });
        } else if (!o.e1 && s.r > o.r) Object.assign(o, { r: s.r, d: l.date });
      }
  return b;
}

export const volume = (l: WorkoutLog) => (l.ex || []).reduce((a, e) => a + e.sets.reduce((x, s) => x + s.r * s.w, 0), 0);

export function dayStreak(S: Ready, now = today()) {
  let n = 0, d = now;
  if (!logsOn(S, d).length) d = addDays(d, -1);
  while (logsOn(S, d).length) { n++; d = addDays(d, -1); }
  return n;
}

export function weekStreak(S: Ready, now = today()) {
  const tgt = +S.profile.days;
  const cnt = (w: string) => new Set(S.logs.filter((l) => l.date >= w && l.date <= addDays(w, 6)).map((l) => l.date)).size;
  let n = 0, ws = wkStart(now);
  if (cnt(ws) >= tgt) n++;
  ws = addDays(ws, -7);
  while (ws >= wkStart(S.profile.start) && cnt(ws) >= tgt) { n++; ws = addDays(ws, -7); }
  return n;
}

export function addInsight(S: Ready, t: string, d = today()) {
  S.insights.unshift({ d, t });
  S.insights = S.insights.slice(0, 8);
}

export type FinishResult = { ok: true; message: string } | { ok: false; message: string };

/**
 * Logs today's session from the draft and adapts the plan. Mutates S.
 * - Weight goes up when every set hits the top of the rep range at effort ≤ 8; down 10% when reps drop at effort ≥ 9.
 * - Bodyweight moves raise the rep target instead.
 * - Overall volume (sets) rises when sessions feel easy and falls when they are very hard.
 */
export function finishWorkout(S: Ready, date = today()): FinishResult {
  const u = units(S.profile);
  const type = plannedType(S, date), W = buildWorkout(S, date, type), dr = S.draft[date];
  if (!dr || dr.key !== type) return { ok: false, message: 'Nothing logged yet for this session.' };
  const rpe = +dr.rpe || 7;
  let planned = 0, done = 0;
  const ex: ExerciseLog[] = [];
  for (const m of W.main) {
    if (m.kind === 'cardio') { planned++; if (+(dr.cardio?.min ?? m.target ?? 0) > 0 && dr.cardio?.min !== '0') done++; continue; }
    if (m.kind === 'check') { planned++; if (dr.checks?.[m.id]) done++; continue; }
    planned += m.sets;
    const ds = (dr.sets[m.id] || []).filter((s) => s?.done);
    done += Math.min(ds.length, m.sets);
    if (ds.length)
      ex.push({
        id: m.id, name: m.name,
        sets: ds.map((s) => ({
          r: Math.max(0, +(s.r ?? m.lo) || 0),
          w: m.weighted ? Math.max(0, u.fromU(+(s.w ?? (m.w ? u.nW(m.w) : 0)) || 0)) : 0,
        })),
      });
  }
  if (!done)
    return { ok: false, message: W.kind === 'mob' ? 'Tick at least one move first' : W.kind === 'cardio' || W.kind === 'rec' ? 'Enter your minutes first' : 'Tick at least one set as done first' };

  const comp = planned ? done / planned : 1, dur = +dr.dur || W.dur;
  const before = bests(S.logs);
  const log: WorkoutLog = {
    id: uid(), date, type, title: W.title, dur,
    kcal: +dr.kcal || estKcal(S, W.kind, W.main[0]?.name || '', dur),
    rpe, comp: Math.round(comp * 100), dist: dr.cardio?.dist ? u.fromD(+dr.cardio.dist) : 0, ex,
    notes: String(dr.notes || '').slice(0, 500),
  };

  const prs: string[] = [];
  const after = bests([log]);
  for (const id in after) {
    const a = after[id], b = before[id];
    if (a.e1 && b && a.e1 > b.e1 + 0.01) prs.push(`${a.name}: ${u.fmtW(a.w)} × ${a.r}`);
    else if (!a.e1 && b && !b.e1 && a.r > b.r) prs.push(`${a.name}: ${a.r} ${EXI[id]?.hold ? 's' : 'reps'}`);
  }

  for (const rec of ex) {
    const m = W.main.find((x) => x.id === rec.id), e = EXI[rec.id];
    if (!m || !e) continue;
    const w = Math.max(...rec.sets.map((s) => s.w));
    const allTop = rec.sets.length >= m.sets && rec.sets.every((s) => s.r >= m.hi);
    const low = rec.sets.some((s) => s.r < m.lo);
    const prev = S.prog[rec.id];
    let nw = w, reps = prev?.reps;
    if (m.weighted && w > 0) {
      const inc = /^k$/.test(e.eq) ? 4 : /d/.test(e.eq) && !/b/.test(e.eq) ? 2 : 2.5;
      if (allTop && rpe <= 8 && !W.deload) { nw = w + inc; addInsight(S, `${e.name}: you hit the top of the rep range, so next time try ${u.fmtW(nw)}.`, date); }
      else if (low && rpe >= 9) { nw = Math.round(w * 0.9 * 2) / 2; addInsight(S, `${e.name}: reps dropped below target, so the weight comes down to ${u.fmtW(nw)} to rebuild.`, date); }
      else if (W.deload) nw = prev?.w || w;
    } else if (!m.weighted && !e.hold) {
      if (allTop) { reps = m.hi + 2; if (reps >= 25) addInsight(S, `${e.name} is getting easy — try a harder variation or add load.`, date); }
      else if (low) reps = m.hi;
    }
    S.prog[rec.id] = { w: nw, last: rec.sets.map((s) => s.r), d: date, reps };
  }

  const vf = S.volF || 1;
  if (!W.deload && W.kind === 'str') {
    if (comp >= 0.95 && rpe <= 6) S.volF = clamp(vf + 0.05, 0.7, 1.3);
    else if (comp < 0.75 || rpe >= 9) S.volF = clamp(vf - 0.1, 0.7, 1.3);
    if (S.volF > vf) addInsight(S, 'Sessions are feeling comfortable, so your coach added a little more volume.', date);
    if (S.volF < vf) addInsight(S, 'That one was tough, so upcoming sessions have slightly fewer sets while you recover.', date);
  }

  S.logs.push(log);
  S.logs.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  delete S.draft[date];
  return { ok: true, message: prs.length ? 'New personal record! ' + prs[0] : 'Workout logged. Nice work.' };
}

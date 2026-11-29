import { DIET_OK, MEALS, SHARE } from '../data/meals';
import type { Meal, Ready, Slot } from '../lib/types';
import { addDays, clamp, daysBetween, rng, today } from '../lib/util';

export interface Targets {
  bmr: number; tdee: number; kcal: number; p: number; c: number; f: number;
  floor: number; floored: boolean; minor: boolean; bmi: number; water: number;
}

/**
 * Daily targets. BMR uses Mifflin-St Jeor, or Katch-McArdle when body fat is known.
 * Calories never go below a safe floor (and never below BMR); under-18s stay at maintenance.
 */
export function targets(S: Ready): Targets {
  const p = S.profile, kg = p.kg, cm = p.cm, a = p.age, minor = a < 18;
  const sx = p.sex === 'male' ? 5 : p.sex === 'female' ? -161 : -78;
  const bmr = p.bf ? 370 + 21.6 * kg * (1 - p.bf / 100) : 10 * kg + 6.25 * cm - 5 * a + sx;
  const tdee = bmr * p.act;
  let kcal = tdee;
  const g = p.goal;
  if (!minor) {
    if (g === 'weight' || g === 'fat') kcal = tdee - Math.min(500, tdee * 0.2);
    else if (g === 'muscle') kcal = tdee * 1.1;
    else if (g === 'strength' || g === 'endurance') kcal = tdee * 1.05;
    kcal += S.kcalAdj || 0;
  }
  const floor = Math.round(Math.max(p.sex === 'male' ? 1500 : p.sex === 'female' ? 1200 : 1350, bmr));
  const floored = kcal < floor;
  kcal = Math.round(Math.max(kcal, floor) / 10) * 10;
  const h = cm / 100, bmi = kg / (h * h), ref = bmi > 30 ? 27 * h * h : kg;
  const pf = { weight: 1.8, fat: 2, muscle: 1.8, strength: 1.8, endurance: 1.5, general: 1.4 }[g] || 1.6;
  const prot = Math.round(p.bf ? kg * (1 - p.bf / 100) * (pf + 0.3) : ref * pf);
  let c: number, f: number;
  if (p.diet === 'keto') { c = 25; f = (kcal - prot * 4 - c * 4) / 9; }
  else if (p.diet === 'lowcarb') { c = (kcal * 0.2) / 4; f = (kcal - prot * 4 - c * 4) / 9; }
  else { f = Math.max((kcal * 0.28) / 9, kg * 0.6); c = (kcal - prot * 4 - f * 9) / 4; }
  return {
    bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, p: prot, c: Math.max(0, Math.round(c)), f: Math.max(0, Math.round(f)),
    floor, floored, minor, bmi, water: clamp(Math.round((kg * 35) / 250), 6, 16),
  };
}

export function mealOK(S: Ready, m: Meal) {
  const p = S.profile;
  if (!DIET_OK[p.diet].includes(m.diet)) return false;
  if (p.diet === 'keto' && !m.fl.includes('k')) return false;
  if (p.diet === 'lowcarb' && !/[kl]/.test(m.fl)) return false;
  if ([...m.al].some((a) => (p.allergy || '').includes(a))) return false;
  const txt = (m.name + ' ' + m.ing.join(' ')).toLowerCase();
  return !(p.avoidList || []).some((w) => w && txt.includes(w));
}

export interface PlannedMeal { slot: Slot; m: Meal | null; x: number; kcal: number; p: number; c: number; f: number; n: number }

/** Picks a meal per slot (stable per day, swappable) and scales the portion to the calorie target. */
export function dayMeals(S: Ready, date: string): PlannedMeal[] {
  const t = targets(S);
  return (['b', 'l', 'd', 's'] as Slot[]).map((sl) => {
    const list = MEALS.filter((m) => m.slot === sl && mealOK(S, m));
    if (!list.length) return { slot: sl, m: null, x: 0, kcal: 0, p: 0, c: 0, f: 0, n: 0 };
    const i = (Math.floor(rng(date + sl)() * list.length) + (S.swap[date + '|' + sl] || 0)) % list.length;
    const m = list[i];
    const x = clamp(Math.round(((SHARE[sl] * t.kcal) / m.kcal) * 4) / 4, 0.5, 2);
    return { slot: sl, m, x, kcal: Math.round(m.kcal * x), p: Math.round(m.p * x), c: Math.round(m.c * x), f: Math.round(m.f * x), n: list.length };
  });
}

export function eatenTotals(S: Ready, date: string) {
  const e = S.eaten[date] || {};
  let k = 0, p = 0, c = 0, f = 0;
  for (const m of dayMeals(S, date)) if (m.m && e[m.slot]) { k += m.kcal; p += m.p; c += m.c; f += m.f; }
  for (const x of S.extra[date] || []) { k += +x.k || 0; p += +x.p || 0; }
  return { k, p, c, f };
}

/** Weight change in kg per week over the last 4 weeks (linear regression), or null if too little data. */
export function weightTrend(S: Ready, now = today()) {
  const cut = addDays(now, -28);
  const w = S.weights.filter((x) => x.d >= cut);
  if (w.length < 3) return null;
  if (daysBetween(w[0].d, w[w.length - 1].d) < 10) return null;
  const xs = w.map((x) => daysBetween(w[0].d, x.d)), ys = w.map((x) => x.kg);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  let num = 0, den = 0;
  xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
  return den ? (num / den) * 7 : null;
}

/** Nudges calories from the weight trend, at most every 14 days, within ±300 kcal. Mutates S; returns an explanation. */
export function adaptCalories(S: Ready, now = today()): string | null {
  const p = S.profile;
  if (p.age < 18) return null;
  if (S.lastAdj && daysBetween(S.lastAdj, now) < 14) return null;
  const r = weightTrend(S, now);
  if (r == null) return null;
  let adj = 0, why = '';
  if (p.goal === 'weight' || p.goal === 'fat') {
    if (r > -0.1) { adj = -100; why = 'Your weight has held steady for a couple of weeks'; }
    else if (r < -p.kg * 0.01) { adj = 150; why = 'You are losing faster than 1% of body weight a week'; }
  } else if (p.goal === 'muscle') {
    if (r < 0.1) { adj = 100; why = 'Your weight is not moving up yet'; }
    else if (r > 0.5) { adj = -100; why = 'You are gaining faster than needed'; }
  }
  if (!adj) return null;
  const before = S.kcalAdj || 0;
  S.kcalAdj = clamp(before + adj, -300, 300);
  if (S.kcalAdj === before) return null;
  S.lastAdj = now;
  return `${why}, so your daily calorie target ${adj > 0 ? 'went up' : 'went down'} by ${Math.abs(adj)} kcal.`;
}

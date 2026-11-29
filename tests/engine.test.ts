import { describe, expect, it } from 'vitest';
import { blankData } from '../src/store/useApp';
import { buildWorkout, plannedType } from '../src/engine/training';
import { targets, dayMeals, adaptCalories } from '../src/engine/nutrition';
import { finishWorkout } from '../src/engine/progress';
import { EXI } from '../src/data/exercises';
import type { Profile, Ready } from '../src/lib/types';
import { addDays } from '../src/lib/util';

const base: Profile = {
  name: 'Test', age: 30, sex: 'female', units: 'met', cm: 165, kg: 65, bf: 0, act: 1.55, goal: 'general', exp: 'intermediate',
  loc: 'gym', eq: '', dur: 45, days: 3, diet: 'omni', allergy: '', avoid: '', avoidList: [], inj: '', injNote: '', med: '', start: '2026-11-02',
};
const make = (p: Partial<Profile> = {}): Ready => ({ ...blankData(), profile: { ...base, ...p } }) as Ready;
const MON = '2026-11-02', SAT = '2026-11-07';

describe('nutrition targets', () => {
  it('uses Mifflin-St Jeor for BMR', () => {
    // 10*65 + 6.25*165 - 5*30 - 161 = 1370.25
    expect(targets(make()).bmr).toBe(1370);
  });
  it('sets a deficit for weight loss but never below the safe floor', () => {
    const t = targets(make({ goal: 'weight', act: 1.2, kg: 45, cm: 150, age: 60 }));
    expect(t.kcal).toBeGreaterThanOrEqual(1200);
    expect(t.kcal).toBeGreaterThanOrEqual(t.bmr);
  });
  it('keeps under-18s at maintenance', () => {
    const t = targets(make({ goal: 'weight', age: 16 }));
    expect(t.minor).toBe(true);
    expect(Math.abs(t.kcal - t.tdee)).toBeLessThan(10);
  });
  it('caps keto carbs at 25 g', () => expect(targets(make({ diet: 'keto' })).c).toBe(25));
});

describe('meal plans', () => {
  it('respects vegan diets and allergies', () => {
    const S = make({ diet: 'vegan', allergy: 'nPs' });
    for (const m of dayMeals(S, MON)) {
      if (!m.m) continue;
      expect(m.m.diet).toBe('vg');
      expect(m.m.al).not.toMatch(/[nPs]/);
    }
  });
  it('drops meals containing foods to avoid', () => {
    const S = make({ avoidList: ['chicken'] });
    for (let i = 0; i < 7; i++) for (const m of dayMeals(S, addDays(MON, i))) expect(m.m?.name.toLowerCase()).not.toContain('chicken');
  });
});

describe('workout planning', () => {
  it('follows the weekly template, with Sunday as recovery', () => {
    const S = make({ days: 3 });
    expect(plannedType(S, MON)).toBe('full');
    expect(plannedType(S, SAT)).toBe('rest');
    expect(plannedType(S, addDays(SAT, 1))).toBe('recovery');
  });
  it('leaves out exercises that load an injured knee', () => {
    const S = make({ inj: 'K' });
    const W = buildWorkout(S, MON, 'lower');
    expect(W.main.length).toBeGreaterThan(0);
    for (const m of W.main) expect(EXI[m.id].st).not.toContain('K');
  });
  it('only uses equipment the user has at home', () => {
    const S = make({ loc: 'home', eq: '' });
    for (const m of buildWorkout(S, MON, 'full').main) expect(EXI[m.id].eq.split('|').some((g) => g === 'n')).toBe(true);
  });
  it('lightens every 4th week (deload)', () => {
    const S = make();
    const normal = buildWorkout(S, MON, 'full'), deload = buildWorkout(S, addDays(MON, 21), 'full');
    expect(deload.deload).toBe(true);
    expect(deload.main[0].sets).toBeLessThan(normal.main[0].sets);
  });
});

describe('progression', () => {
  it('adds weight after hitting the top of the rep range at moderate effort', () => {
    const S = make({ goal: 'muscle' });
    const W = buildWorkout(S, MON, 'full');
    const m = W.main.find((x) => x.weighted)!;
    S.draft[MON] = { key: 'full', sets: { [m.id]: Array.from({ length: m.sets }, () => ({ r: String(m.hi), w: '40', done: true })) }, cardio: {}, checks: {}, rpe: 7, dur: '45', kcal: '', notes: '' };
    const res = finishWorkout(S, MON);
    expect(res.ok).toBe(true);
    expect(S.prog[m.id].w).toBeGreaterThan(40);
    expect(S.logs).toHaveLength(1);
  });
  it('refuses to log an empty session', () => {
    const S = make();
    S.draft[MON] = { key: 'full', sets: {}, cardio: {}, checks: {}, rpe: 7, dur: '45', kcal: '', notes: '' };
    expect(finishWorkout(S, MON).ok).toBe(false);
  });
});

describe('calorie adaptation', () => {
  it('lowers calories when weight loss stalls', () => {
    const S = make({ goal: 'weight' });
    const now = '2026-11-30';
    S.weights = [0, 7, 14, 21].map((d) => ({ d: addDays('2026-11-09', d), kg: 65 }));
    expect(adaptCalories(S, now)).toMatch(/went down/);
    expect(S.kcalAdj).toBe(-100);
  });
});

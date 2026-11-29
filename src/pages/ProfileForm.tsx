import { useState, type FormEvent } from 'react';
import { ACT, ALG, DIETS, EQ, EXP, GOALS, INJ, LOC } from '../data/options';
import { Opt } from '../components/ui';
import type { Profile } from '../lib/types';
import { today } from '../lib/util';

type Form = {
  name: string; age: string; sex: Profile['sex']; units: Profile['units']; cm: string; ft: string; inch: string; wt: string; bf: string;
  act: string; goal: Profile['goal']; exp: Profile['exp']; loc: Profile['loc']; eq: string; dur: string; days: string;
  diet: Profile['diet']; allergy: string; avoid: string; inj: string; injNote: string; med: string; ok: boolean;
};

function toForm(p: Profile | null): Form {
  if (!p) return { name: '', age: '', sex: 'female', units: 'met', cm: '', ft: '', inch: '', wt: '', bf: '', act: '1.375', goal: 'general', exp: 'beginner', loc: 'home', eq: '', dur: '45', days: '3', diet: 'omni', allergy: '', avoid: '', inj: '', injNote: '', med: '', ok: false };
  const imp = p.units === 'imp', inches = p.cm / 2.54, ft = Math.floor(inches / 12);
  return {
    name: p.name, age: String(p.age), sex: p.sex, units: p.units, cm: String(Math.round(p.cm)), ft: String(ft), inch: String(Math.round(inches - ft * 12)),
    wt: String(Math.round((imp ? p.kg * 2.20462 : p.kg) * 10) / 10), bf: p.bf ? String(p.bf) : '', act: String(p.act), goal: p.goal, exp: p.exp, loc: p.loc, eq: p.eq,
    dur: String(p.dur), days: String(p.days), diet: p.diet, allergy: p.allergy, avoid: p.avoid, inj: p.inj, injNote: p.injNote, med: p.med, ok: true,
  };
}

const heightCm = (f: Form) => (f.units === 'imp' ? ((+f.ft || 0) * 12 + (+f.inch || 0)) * 2.54 : +f.cm);
const weightKg = (f: Form) => (f.units === 'imp' ? +f.wt / 2.20462 : +f.wt);

function checkStep(f: Form, i: number): string {
  if (i === 0) {
    if (!f.name.trim()) return 'Please add your name.';
    const a = +f.age;
    if (!a) return 'Please add your age.';
    if (a < 13) return 'FitCoach is for people aged 13 and over.';
    if (a > 100) return 'Please check your age.';
    const cm = heightCm(f), kg = weightKg(f);
    if (!(cm >= 120 && cm <= 230)) return 'Please check your height.';
    if (!(kg >= 25 && kg <= 320)) return 'Please check your weight.';
    if (f.bf && !(+f.bf >= 3 && +f.bf <= 60)) return 'Body fat should be between 3 and 60%.';
  }
  if (i === 4 && !f.ok) return 'Please tick the box to confirm.';
  return '';
}

const toggle = (s: string, c: string) => (s.includes(c) ? s.replace(c, '') : s + c);

/** Five-step onboarding (wizard) or one long settings form. */
export function ProfileForm({ initial, wizard, onSave }: { initial: Profile | null; wizard: boolean; onSave: (p: Profile) => void }) {
  const [f, setF] = useState<Form>(() => toForm(initial));
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const radios = <K extends keyof Form>(k: K, opts: readonly (readonly string[])[]) => (
    <div className="opts">{opts.map(([v, l, s]) => <Opt key={v} type="radio" name={k} value={v} label={l} small={s} checked={String(f[k]) === v} onChange={() => set(k, v as Form[K])} />)}</div>
  );
  const checks = (k: 'eq' | 'allergy' | 'inj', opts: readonly (readonly string[])[]) => (
    <div className="opts">{opts.map(([v, l]) => <Opt key={v} type="checkbox" name={k} value={v} label={l} checked={f[k].includes(v)} onChange={() => set(k, toggle(f[k], v))} />)}</div>
  );

  const steps = [
    <fieldset key="0">
      <legend>About you</legend>
      <p className="mut">Used to work out your calorie needs and starting loads.</p>
      <label>Name<input value={f.name} maxLength={40} autoComplete="given-name" onChange={(e) => set('name', e.target.value)} /></label>
      <div className="g2">
        <label>Age<input type="number" inputMode="numeric" min={13} max={100} value={f.age} onChange={(e) => set('age', e.target.value)} /></label>
        <label>Sex (for calorie maths)
          <select value={f.sex} onChange={(e) => set('sex', e.target.value as Form['sex'])}>
            <option value="female">Female</option><option value="male">Male</option><option value="other">Prefer not to say</option>
          </select>
        </label>
      </div>
      <p className="q">Units</p>
      {radios('units', [['met', 'Metric', 'kg, cm, km'], ['imp', 'Imperial', 'lb, ft/in, miles']])}
      {f.units === 'met'
        ? <div className="g2"><label>Height (cm)<input type="number" inputMode="numeric" value={f.cm} onChange={(e) => set('cm', e.target.value)} /></label></div>
        : <div className="g2"><label>Height (ft)<input type="number" inputMode="numeric" value={f.ft} onChange={(e) => set('ft', e.target.value)} /></label><label>(in)<input type="number" inputMode="numeric" value={f.inch} onChange={(e) => set('inch', e.target.value)} /></label></div>}
      <div className="g2">
        <label>Weight ({f.units === 'imp' ? 'lb' : 'kg'})<input type="number" inputMode="decimal" step="0.1" value={f.wt} onChange={(e) => set('wt', e.target.value)} /></label>
        <label>Body fat % (optional)<input type="number" inputMode="decimal" step="0.1" value={f.bf} onChange={(e) => set('bf', e.target.value)} /></label>
      </div>
    </fieldset>,
    <fieldset key="1">
      <legend>Goal and activity</legend>
      <p className="q">Main goal</p>{radios('goal', GOALS)}
      <p className="q">Daily activity outside workouts</p>{radios('act', ACT)}
      <p className="q">Training experience</p>{radios('exp', EXP)}
    </fieldset>,
    <fieldset key="2">
      <legend>How you train</legend>
      <p className="q">Where</p>{radios('loc', LOC)}
      <p className="q">Equipment you have <span className="mut small">(gyms are assumed to have everything)</span></p>{checks('eq', EQ)}
      <div className="g2">
        <label>Session length<select value={f.dur} onChange={(e) => set('dur', e.target.value)}>{[20, 30, 45, 60, 75, 90].map((v) => <option key={v} value={v}>{v} min</option>)}</select></label>
        <label>Days per week<select value={f.days} onChange={(e) => set('days', e.target.value)}>{[1, 2, 3, 4, 5, 6, 7].map((v) => <option key={v} value={v}>{v} day{v > 1 ? 's' : ''}</option>)}</select></label>
      </div>
    </fieldset>,
    <fieldset key="3">
      <legend>Food</legend>
      <p className="q">Diet</p>{radios('diet', DIETS)}
      <p className="q">Allergies and intolerances</p>{checks('allergy', ALG)}
      <label>Foods to avoid <span className="mut small">(comma separated)</span><input value={f.avoid} maxLength={200} placeholder="e.g. mushrooms, tofu" onChange={(e) => set('avoid', e.target.value)} /></label>
    </fieldset>,
    <fieldset key="4">
      <legend>Health</legend>
      <p className="mut">Exercises that load these areas are left out of your plan.</p>
      <p className="q">Current injuries or pain</p>{checks('inj', INJ)}
      <label>Injury details (optional)<input value={f.injNote} maxLength={200} onChange={(e) => set('injNote', e.target.value)} /></label>
      <label>Medical conditions or limitations (optional)<textarea value={f.med} maxLength={400} placeholder="e.g. asthma, high blood pressure, pregnancy" onChange={(e) => set('med', e.target.value)} /></label>
      <label className="consent">
        <input type="checkbox" checked={f.ok} onChange={(e) => set('ok', e.target.checked)} />
        <span>I understand FitCoach gives general guidance, not medical advice, and I'll check with a doctor first if I have a health condition, am pregnant, or am returning from injury.</span>
      </label>
    </fieldset>,
  ];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (wizard && step < 4) { next(); return; }
    for (let i = 0; i < 5; i++) {
      const m = checkStep(f, i);
      if (m) { if (wizard) setStep(i); setErr(m); return; }
    }
    const avoid = f.avoid.trim();
    onSave({
      name: f.name.trim().slice(0, 40), age: +f.age, sex: f.sex, units: f.units, cm: heightCm(f), kg: weightKg(f), bf: f.bf ? +f.bf : 0,
      act: +f.act, goal: f.goal, exp: f.exp, loc: f.loc, eq: f.eq, dur: +f.dur, days: +f.days, diet: f.diet, allergy: f.allergy,
      avoid, avoidList: avoid.toLowerCase().split(',').map((s) => s.trim()).filter(Boolean),
      inj: f.inj, injNote: f.injNote.trim(), med: f.med.trim(), start: initial?.start || today(),
    });
  };
  const next = () => {
    const m = checkStep(f, step);
    if (m) { setErr(m); return; }
    setErr('');
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo(0, 0);
  };

  return (
    <form onSubmit={submit} noValidate>
      {wizard && <div className="steps">{steps.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>}
      {wizard ? steps[step] : steps.map((s, i) => <div key={i}>{i > 0 && <hr />}{s}</div>)}
      <p className="err" role="alert">{err}</p>
      <div className="row">
        {wizard && step > 0 && <button type="button" className="btn ghost" onClick={() => { setErr(''); setStep(step - 1); }}>Back</button>}
        {wizard && step < 4
          ? <button type="button" className="btn" onClick={next}>Next</button>
          : <button className="btn">{initial ? 'Save changes' : 'Build my plan'}</button>}
      </div>
    </form>
  );
}

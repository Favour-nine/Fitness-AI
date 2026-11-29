import { useState, type FormEvent } from 'react';
import { SLOT_NAMES } from '../data/meals';
import { dayMeals, eatenTotals, targets } from '../engine/nutrition';
import { MacroRow, Ring } from '../components/ui';
import { addDays, n0, today, wkStart } from '../lib/util';
import { useReady, useUpdate } from '../store/useApp';

const GOAL_NOTE: Record<string, string> = {
  weight: 'Goal: up to 20% deficit, max 500 kcal.', fat: 'Goal: up to 20% deficit, max 500 kcal, high protein.',
  muscle: 'Goal: 10% surplus.', strength: 'Goal: 5% surplus.', endurance: 'Goal: 5% surplus for training fuel.', general: 'Goal: maintenance.',
};

export default function Fuel() {
  const S = useReady(), update = useUpdate(), p = S.profile, t = today();
  const tg = targets(S), et = eatenTotals(S, t), meals = dayMeals(S, t), eaten = S.eaten[t] || {}, water = S.water[t] || 0;
  const [food, setFood] = useState({ n: '', k: '', p: '' });
  const planKcal = meals.reduce((a, x) => a + x.kcal, 0), planP = meals.reduce((a, x) => a + x.p, 0);

  const groceries: Record<string, number> = {};
  const ws = wkStart(t);
  for (let i = 0; i < 7; i++) for (const x of dayMeals(S, addDays(ws, i))) if (x.m) for (const g of x.m.ing) groceries[g] = (groceries[g] || 0) + 1;
  const glist = Object.entries(groceries).sort((a, b) => a[0].localeCompare(b[0]));

  const addFood = (e: FormEvent) => {
    e.preventDefault();
    if (!food.n.trim() || food.k === '') return;
    update((S) => { (S.extra[t] ||= []).push({ n: food.n.trim().slice(0, 60), k: +food.k || 0, p: +food.p || 0 }); });
    setFood({ n: '', k: '', p: '' });
  };

  return (
    <>
      <section className="hero">
        <p className="lbl">Daily target</p>
        <div className="hgrid">
          <div>
            <div className="big">{n0(tg.kcal)} <span>kcal</span></div>
            <p className="meta flush">Protein {tg.p} g · Carbs {tg.c} g · Fat {tg.f} g</p>
          </div>
          <Ring frac={tg.kcal ? et.k / tg.kcal : 0}><b>{n0(Math.max(0, tg.kcal - et.k))}</b><small>left</small></Ring>
        </div>
      </section>
      <div className="sec">
        <div className="card">
          <MacroRow name="Calories" got={et.k} target={tg.kcal} unit="kcal" />
          <MacroRow name="Protein" got={et.p} target={tg.p} unit="g" />
          <MacroRow name="Carbs" got={et.c} target={tg.c} unit="g" />
          <MacroRow name="Fat" got={et.f} target={tg.f} unit="g" />
          <p className="small mut gap">
            BMR {n0(tg.bmr)} kcal ({p.bf ? 'Katch-McArdle, from body fat' : 'Mifflin-St Jeor'}) × activity {p.act} = TDEE {n0(tg.tdee)} kcal.{' '}
            {tg.minor ? 'Under 18: kept at maintenance.' : GOAL_NOTE[p.goal]}
            {S.kcalAdj ? ` Adjusted ${S.kcalAdj > 0 ? '+' : ''}${S.kcalAdj} kcal from your weight trend.` : ''}
            {tg.floored ? ` Held at a safe minimum of ${n0(tg.floor)} kcal.` : ''}
          </p>
        </div>

        <h2 className="gap-top">Today's meals</h2>
        <p className="mut small">Plan totals {n0(planKcal)} kcal and {planP} g protein. Portions scale to your target; values are estimates, so check labels, especially for allergies.</p>
        {meals.map((x) => {
          if (!x.m) return <div className="card" key={x.slot}><p className="slot">{SLOT_NAMES[x.slot]}</p><p>No meal in the library fits your diet, allergies and foods to avoid. Add your own below.</p></div>;
          const on = !!eaten[x.slot];
          return (
            <article className={'card meal' + (on ? ' eaten' : '')} key={x.slot}>
              <div>
                <p className="slot">{SLOT_NAMES[x.slot]}{x.x !== 1 && ` · ${x.x}× portion`}</p>
                <h3>{x.m.name}</h3>
                <p className="small mut">{x.kcal} kcal · P {x.p} g · C {x.c} g · F {x.f} g</p>
                <ul>{x.m.ing.map((i) => <li key={i}>{i}</li>)}</ul>
              </div>
              <div className="acts">
                <button className={'btn sm' + (on ? ' ghost' : '')} aria-pressed={on} onClick={() => update((S) => { (S.eaten[t] ||= {})[x.slot] = !on; })}>{on ? 'Eaten ✓' : 'Mark eaten'}</button>
                {x.n > 1 && <button className="btn sm ghost" onClick={() => update((S) => { const k = t + '|' + x.slot; S.swap[k] = (S.swap[k] || 0) + 1; if (S.eaten[t]) delete S.eaten[t][x.slot]; })}>Swap</button>}
              </div>
            </article>
          );
        })}

        <div className="card">
          <h3>Add something else</h3>
          {(S.extra[t] || []).map((x, i) => (
            <div className="note row spread" key={i}>
              <span>{x.n} · {n0(x.k)} kcal · {n0(x.p)} g protein</span>
              <button className="link" onClick={() => update((S) => { S.extra[t]?.splice(i, 1); })}>Remove</button>
            </div>
          ))}
          <form className="g3 end" onSubmit={addFood}>
            <label className="span">Food<input required maxLength={60} placeholder="e.g. Flat white" value={food.n} onChange={(e) => setFood({ ...food, n: e.target.value })} /></label>
            <label>kcal<input required type="number" min={0} inputMode="numeric" value={food.k} onChange={(e) => setFood({ ...food, k: e.target.value })} /></label>
            <label>Protein (g)<input type="number" min={0} inputMode="numeric" value={food.p} onChange={(e) => setFood({ ...food, p: e.target.value })} /></label>
            <button className="btn">Add</button>
          </form>
        </div>

        <div className="card">
          <h3>Water</h3>
          <p className="mut small">Aim for about {tg.water} glasses (250 ml), more on training days.</p>
          <div className="glass">
            {Array.from({ length: tg.water }, (_, i) => (
              <button key={i} className={i < water ? 'on' : ''} aria-label={`${i + 1} glasses`} onClick={() => update((S) => { S.water[t] = (S.water[t] || 0) === i + 1 ? i : i + 1; })} />
            ))}
          </div>
        </div>

        <details className="card">
          <summary>This week's shopping list ({glist.length} items)</summary>
          <ul>{glist.map(([g, n]) => <li key={g}>{g}{n > 1 && <span className="mut"> × {n}</span>}</li>)}</ul>
        </details>
      </div>
    </>
  );
}

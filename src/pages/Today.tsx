import { Link, useNavigate } from 'react-router-dom';
import { SHORT, TYPES } from '../data/plans';
import { targets, eatenTotals } from '../engine/nutrition';
import { buildWorkout, logsOn, plannedType, readiness, recoveryAdvice, weekIdx } from '../engine/training';
import { MacroRow, Ring } from '../components/ui';
import { addDays, DAY_NAMES, fmtDate, today, wkStart } from '../lib/util';
import type { Checkin } from '../lib/types';
import { useReady, useUI, useUpdate } from '../store/useApp';
import { useState } from 'react';

export default function Today() {
  const S = useReady(), update = useUpdate(), nav = useNavigate(), toast = useUI((s) => s.showToast);
  const [hideRec, setHideRec] = useState(false);
  const p = S.profile, t = today(), type = plannedType(S, t), W = buildWorkout(S, t, type), done = logsOn(S, t).length > 0, ws = wkStart(t);
  const doneWk = new Set(S.logs.filter((l) => l.date >= ws && l.date <= addDays(ws, 6)).map((l) => l.date)).size;
  const hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const wk = weekIdx(S, t);
  const meta = W.kind === 'rest'
    ? `Recover well today. Tomorrow: ${SHORT[plannedType(S, addDays(t, 1))]}.`
    : `About ${W.dur} min · ${W.main.length} ${W.kind === 'str' ? 'exercises' : W.kind === 'hiit' ? 'moves' : 'blocks'} · week ${(wk % 4) + 1} of 4${W.deload ? ' (deload)' : ''}`;
  const rec = ['str', 'hiit', 'cardio'].includes(W.kind) && !done && !hideRec ? recoveryAdvice(S, t) : null;
  const c = S.checkin[t] || {}, rd = readiness(S, t), tg = targets(S), et = eatenTotals(S, t);

  const setCheckin = (k: keyof Checkin, v: number) => update((S) => { S.checkin[t] = { ...(S.checkin[t] || {}), [k]: v }; });
  const seg = (k: keyof Checkin, label: string, lo: string, hi: string) => (
    <>
      <p className="q">{label}</p>
      <div className="seg" role="group" aria-label={label}>
        {[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-pressed={c[k] === v} onClick={() => setCheckin(k, v)}>{v}</button>)}
      </div>
      <div className="ends"><span>{lo}</span><span>{hi}</span></div>
    </>
  );

  return (
    <>
      <section className="hero">
        <p className="kick">{greet}, {p.name} · {fmtDate(t)}</p>
        <div className="hgrid">
          <div>
            <p className="lbl">Today's session</p>
            <h1>{W.title}</h1>
            <p className="meta">{meta}</p>
            <div className="row">
              {done && <span className="pill">Logged ✓</span>}
              <Link className="btn" to="/train">{done ? 'View or log more' : W.kind === 'rest' ? 'See rest-day plan' : 'Start workout'}</Link>
            </div>
          </div>
          <Ring frac={doneWk / p.days}><b>{doneWk}/{p.days}</b><small>this week</small></Ring>
        </div>
        <div className="week">
          {DAY_NAMES.map((n, i) => {
            const d = addDays(ws, i), k = logsOn(S, d).length;
            return <div key={d} className={'day' + (d === t ? ' now' : '')}><span>{n}</span><b>{SHORT[plannedType(S, d)]}</b><i className={'dot' + (k ? ' on' : '')} /></div>;
          })}
        </div>
      </section>

      <div className="sec">
        {rec && (
          <div className="card warn">
            <h3>Recovery recommended</h3>
            <p>{rec} An easier day now will help you train better this week.</p>
            <div className="row">
              <button className="btn sm" onClick={() => { update((S) => { S.override[t] = 'recovery'; }); toast('Today is now: ' + TYPES.recovery[0]); nav('/train'); }}>Switch to active recovery</button>
              <button className="link" onClick={() => setHideRec(true)}>Keep my session</button>
            </div>
          </div>
        )}
        {(p.med || p.injNote) && (
          <div className="card warn">
            <h3>Train safely</h3>
            <p>You noted {p.med ? 'a medical limitation' : 'an injury'}. Get the go-ahead from your GP or physio before starting, and stop any exercise that causes sharp pain, dizziness or chest discomfort.</p>
          </div>
        )}
        <div className="card">
          <h3>Daily check-in</h3>
          {rd ? (
            <>
              <p>Readiness <b>{rd.score}/15</b>. {rd.score <= 6 ? 'Take it easy today.' : rd.score <= 9 ? 'Your plan has been lightened a little.' : 'You are good to go.'}</p>
              <button className="link" onClick={() => update((S) => { delete S.checkin[t]; })}>Change answers</button>
            </>
          ) : (
            <>
              <p className="mut small">Takes 5 seconds and lets your coach adjust today's session.</p>
              {seg('sleep', 'How did you sleep?', 'Poorly', 'Great')}
              {seg('energy', 'Energy level', 'Drained', 'Full of energy')}
              {seg('sore', 'Muscle soreness', 'None', 'Very sore')}
            </>
          )}
        </div>
        <div className="card">
          <div className="row spread"><h3>Today's fuel</h3><Link to="/fuel" className="small">Meal plan</Link></div>
          <MacroRow name="Calories" got={et.k} target={tg.kcal} unit="kcal" />
          <MacroRow name="Protein" got={et.p} target={tg.p} unit="g" />
        </div>
        <div className="card">
          <h3>Coach notes</h3>
          {S.insights.length
            ? S.insights.slice(0, 4).map((x, i) => <div className="note" key={i}><span className="mut small">{fmtDate(x.d)}</span><br />{x.t}</div>)
            : <p className="mut">As you log workouts and weigh-ins, your coach explains every change it makes to your plan here.</p>}
        </div>
        {tg.minor && <p className="mut small">Because you are under 18, FitCoach keeps calories at maintenance and never sets a deficit. Eat regular, balanced meals, and talk to a parent, school nurse or GP before changing your diet.</p>}
      </div>
    </>
  );
}

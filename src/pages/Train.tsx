import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { TYPES } from '../data/plans';
import { finishWorkout } from '../engine/progress';
import { buildWorkout, estKcal, logsOn, plannedType } from '../engine/training';
import { HowTo } from '../components/ui';
import { Figure } from '../components/Figure';
import { figFor } from '../figures/render';
import { clamp, fmtDate, n0, today, uid, units } from '../lib/util';
import type { Draft, PlannedItem, Ready, Workout } from '../lib/types';
import { useReady, useUI, useUpdate } from '../store/useApp';

const SWAPS = ['full', 'upper', 'lower', 'push', 'pull', 'legs', 'hiit', 'cardio', 'mobility', 'recovery', 'rest'];

function draftFor(S: Ready, date: string, W: Workout): Draft {
  const d = S.draft[date];
  if (d && d.key === W.type) return d;
  return (S.draft[date] = { key: W.type, sets: {}, cardio: {}, checks: {}, rpe: 7, dur: String(W.dur), kcal: '', notes: '' });
}

export default function Train() {
  const S = useReady(), update = useUpdate(), { showToast, startRest } = useUI();
  const u = units(S.profile), t = today(), type = plannedType(S, t), W = buildWorkout(S, t, type);
  const dr = S.draft[t]?.key === type ? S.draft[t] : null;
  const done = logsOn(S, t);
  const edit = (fn: (d: Draft) => void) => update((S) => fn(draftFor(S, t, buildWorkout(S, t, plannedType(S, t)))));
  const setSet = (m: PlannedItem, i: number, patch: Partial<{ r: string; w: string; done: boolean }>) =>
    edit((d) => {
      const arr = d.sets[m.id] || (d.sets[m.id] = []);
      arr[i] = { r: String(m.lo), w: m.w ? String(u.nW(m.w)) : '', ...arr[i], ...patch };
    });
  const swap = (v: string) => update((S) => { S.override[t] = v; });
  const finish = () => {
    let msg = '';
    update((S) => {
      draftFor(S, t, buildWorkout(S, t, plannedType(S, t)));
      msg = finishWorkout(S, t).message;
    });
    showToast(msg);
    window.scrollTo(0, 0);
  };

  const list = (h: string, a: string[], suffix: string) =>
    a.length > 0 && <div className="card"><h3>{h}</h3><ol className="moves">{a.map((x) => <li key={x}>{x}{suffix}</li>)}</ol></div>;

  return (
    <div className="sec">
      <h1 className="page">{W.title}</h1>
      <p className="mut">{fmtDate(t)}{W.kind !== 'rest' && ` · about ${W.dur} min`}</p>
      {W.notes.filter((_, i) => W.kind !== 'rest' || i > 0).map((n) => <p key={n} className="pill wrap">{n}</p>)}
      <label className="small">Swap today's session
        <select value={type} onChange={(e) => swap(e.target.value)}>{SWAPS.map((x) => <option key={x} value={x}>{TYPES[x][0]}</option>)}</select>
      </label>
      <p><Link to="/guide">Browse the exercise guide</Link> · tap any figure to pause it</p>

      {done.length > 0 && (
        <div className="card"><h3>Logged today</h3>
          {done.map((l) => <div className="note" key={l.id}><b>{l.title}</b> · {l.dur} min · {n0(l.kcal)} kcal{l.rpe ? ` · effort ${l.rpe}/10` : ''}</div>)}
        </div>
      )}

      {W.kind === 'rest' ? (
        <div className="card"><h3>Rest day</h3><p>{W.notes[0]}</p>
          <div className="row"><button className="btn sm" onClick={() => swap('mobility')}>Do a mobility flow</button><button className="btn sm ghost" onClick={() => swap('recovery')}>Active recovery</button></div>
        </div>
      ) : (
        <>
          {list('Warm-up', W.warm, W.kind !== 'cardio' ? ' — 30–45 s' : '')}
          {W.main.map((m, i) => {
            if (m.kind === 'cardio') {
              const c = dr?.cardio || {};
              return (
                <article className="card" key={m.id}>
                  <div className="exh"><h3>{m.name}</h3><span className="rx">{m.repsTxt}</span></div>
                  <div className="how"><Figure fig={figFor(m)} label={m.name} /><p className="sugg">{m.sugg}</p></div>
                  <div className="g2">
                    <label>Distance ({u.DU})<input type="number" inputMode="decimal" min={0} step={0.1} placeholder="optional" value={c.dist ?? ''} onChange={(e) => edit((d) => { d.cardio.dist = e.target.value; })} /></label>
                    <label>Minutes<input type="number" inputMode="numeric" min={0} value={c.min ?? String(m.target ?? '')} onChange={(e) => edit((d) => { d.cardio.min = e.target.value; })} /></label>
                  </div>
                </article>
              );
            }
            if (m.kind === 'check')
              return (
                <label className="card row spread check" key={m.id}>
                  <span>{i + 1}. {m.name} <span className="mut small">{m.repsTxt}</span></span>
                  <input type="checkbox" checked={!!dr?.checks?.[m.id]} onChange={(e) => edit((d) => { d.checks[m.id] = e.target.checked; })} />
                </label>
              );
            const sets = dr?.sets[m.id] || [];
            return (
              <article className="card" key={m.id}>
                <div className="exh"><h3>{i + 1}. {m.name}</h3><span className="rx">{m.sets} × {m.repsTxt}{m.restTxt && ` · rest ${m.restTxt}`}</span></div>
                <HowTo item={m} />
                <p className="sugg">{m.sugg}</p>
                <div className="set hd"><span>Set</span><span>{m.hold ? 'Seconds' : 'Reps'}</span><span>{m.weighted ? `Weight (${u.WU})` : ''}</span><span>Done</span></div>
                {Array.from({ length: m.sets }, (_, si) => {
                  const s = sets[si] || {};
                  return (
                    <div className="set" key={si}>
                      <span className="n">{si + 1}</span>
                      <input type="number" inputMode="numeric" min={0} aria-label={`Set ${si + 1} ${m.hold ? 'seconds' : 'reps'}`} value={s.r ?? String(m.lo)} onChange={(e) => setSet(m, si, { r: e.target.value })} />
                      {m.weighted
                        ? <input type="number" inputMode="decimal" min={0} step={0.5} aria-label={`Set ${si + 1} weight in ${u.WU}`} value={s.w ?? (m.w ? String(u.nW(m.w)) : '')} onChange={(e) => setSet(m, si, { w: e.target.value })} />
                        : <span className="mut small center">bodyweight</span>}
                      <input type="checkbox" aria-label={`Set ${si + 1} done`} checked={!!s.done} onChange={(e) => { setSet(m, si, { done: e.target.checked }); if (e.target.checked) startRest(m.rest); }} />
                    </div>
                  );
                })}
              </article>
            );
          })}
          {list('Cool-down', W.cool, ' — 30–45 s each side')}
          <FinishCard S={S} W={W} dr={dr} edit={edit} onFinish={finish} />
        </>
      )}
      <QuickLog onSave={(msg) => showToast(msg)} />
    </div>
  );
}

function FinishCard({ S, W, dr, edit, onFinish }: { S: Ready; W: Workout; dr: Draft | null; edit: (fn: (d: Draft) => void) => void; onFinish: () => void }) {
  const rpe = dr?.rpe ?? 7, dur = dr?.dur ?? String(W.dur);
  return (
    <section className="card">
      <h2>Finish and log</h2>
      <label>Overall effort: <output>{rpe}</output> out of 10
        <input type="range" min={1} max={10} value={rpe} onChange={(e) => edit((d) => { d.rpe = +e.target.value; })} />
      </label>
      <p className="mut small tight">1 very easy · 7 hard, 2–3 reps left · 10 nothing left</p>
      <div className="g2">
        <label>Duration (min)<input type="number" inputMode="numeric" min={1} value={dur} onChange={(e) => edit((d) => { d.dur = e.target.value; })} /></label>
        <label>Calories burned<input type="number" inputMode="numeric" min={0} value={dr?.kcal ?? ''} placeholder={`≈ ${estKcal(S, W.kind, W.main[0]?.name || '', +dur || W.dur)} (estimate)`} onChange={(e) => edit((d) => { d.kcal = e.target.value; })} /></label>
      </div>
      <label>Notes<textarea value={dr?.notes ?? ''} placeholder="How it went, anything that hurt" onChange={(e) => edit((d) => { d.notes = e.target.value; })} /></label>
      <button className="btn full" onClick={onFinish}>Finish workout</button>
    </section>
  );
}

function QuickLog({ onSave }: { onSave: (msg: string) => void }) {
  const S = useReady(), update = useUpdate(), u = units(S.profile), t = today();
  const [f, setF] = useState({ date: t, type: 'full', title: '', dur: '', dist: '', kcal: '', rpe: '6' });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const dur = +f.dur;
    if (!f.title.trim() || !dur) { onSave('Add what you did and how long it took'); return; }
    const kind = (TYPES[f.type] || [])[1] || 'other';
    update((S) => {
      S.logs.push({
        id: uid(), date: f.date > t ? t : f.date, type: f.type, title: f.title.trim().slice(0, 60), dur,
        kcal: +f.kcal || estKcal(S, kind, f.title, dur), rpe: clamp(+f.rpe || 6, 1, 10), comp: 100, dist: f.dist ? u.fromD(+f.dist) : 0, ex: [],
      });
      S.logs.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    });
    setF({ ...f, title: '', dur: '', dist: '', kcal: '' });
    onSave('Activity saved');
  };
  const field = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  return (
    <details className="card">
      <summary>Log a different activity</summary>
      <form onSubmit={submit}>
        <div className="g2">
          <label>Date<input type="date" max={t} {...field('date')} /></label>
          <label>Type<select {...field('type')}>{['full', 'hiit', 'cardio', 'mobility', 'recovery', 'other'].map((x) => <option key={x} value={x}>{x === 'full' ? 'Strength' : TYPES[x][0]}</option>)}</select></label>
        </div>
        <label>What did you do?<input maxLength={60} placeholder="e.g. 5-a-side football" {...field('title')} /></label>
        <div className="g3">
          <label>Minutes<input type="number" inputMode="numeric" min={1} {...field('dur')} /></label>
          <label>Distance ({u.DU})<input type="number" inputMode="decimal" min={0} step={0.1} {...field('dist')} /></label>
          <label>Calories<input type="number" inputMode="numeric" min={0} placeholder="auto" {...field('kcal')} /></label>
        </div>
        <label>Effort (1–10)<input type="number" inputMode="numeric" min={1} max={10} {...field('rpe')} /></label>
        <button className="btn">Save activity</button>
      </form>
    </details>
  );
}

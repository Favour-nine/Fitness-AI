import type { FormEvent } from 'react';
import { EXI } from '../data/exercises';
import { adaptCalories } from '../engine/nutrition';
import { addInsight, bests, dayStreak, volume, weekStreak } from '../engine/progress';
import { WeightChart } from '../components/WeightChart';
import { addDays, fmtDate, iso, n0, today, units, wkStart } from '../lib/util';
import { useReady, useUI, useUpdate } from '../store/useApp';

export default function Progress() {
  const S = useReady(), update = useUpdate(), toast = useUI((s) => s.showToast);
  const p = S.profile, u = units(p), t = today(), ws = wkStart(t);
  const weekLogs = S.logs.filter((l) => l.date >= ws);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const s = addDays(ws, -7 * (7 - i)), e = addDays(s, 6), ls = S.logs.filter((l) => l.date >= s && l.date <= e);
    return { s, v: ls.reduce((a, l) => a + volume(l), 0) };
  });
  const maxV = Math.max(1, ...weeks.map((w) => w.v)), cur = weeks[7].v, prev = weeks[6].v;
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const k = iso(d).slice(0, 7), ls = S.logs.filter((l) => l.date.slice(0, 7) === k);
    return {
      k, label: d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), n: ls.length,
      m: ls.reduce((a, l) => a + (+l.dur || 0), 0), kcal: ls.reduce((a, l) => a + (+l.kcal || 0), 0), dist: ls.reduce((a, l) => a + (+l.dist || 0), 0),
    };
  });
  const prs = Object.entries(bests(S.logs)).sort((a, b) => b[1].e1 - a[1].e1).slice(0, 10);
  const wts = S.weights, lw = wts[wts.length - 1], fw = wts[0];

  const saveWeight = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem('w') as HTMLInputElement;
    const kg = u.fromU(+input.value);
    if (!(kg >= 25 && kg <= 320)) { toast('Please check that weight'); return; }
    update((S) => {
      S.weights = S.weights.filter((w) => w.d !== t);
      S.weights.push({ d: t, kg });
      S.weights.sort((a, b) => (a.d < b.d ? -1 : 1));
      S.profile.kg = kg;
      const msg = adaptCalories(S, t);
      if (msg) addInsight(S, msg, t);
    });
    input.value = '';
    toast('Weight saved');
  };
  const del = (id: string) => {
    const gone = S.logs.find((l) => l.id === id);
    if (!gone) return;
    update((S) => { S.logs = S.logs.filter((l) => l.id !== id); });
    toast('Workout deleted', () => update((S) => { S.logs.push(gone); S.logs.sort((a, b) => (a.date < b.date ? -1 : 1)); }));
  };

  return (
    <div className="sec">
      <h1 className="page">Your progress</h1>
      <div className="kpis">
        <div className="kpi"><b>{new Set(weekLogs.map((l) => l.date)).size}/{p.days}</b><span>workouts this week</span></div>
        <div className="kpi"><b>{dayStreak(S)} d</b><span>day streak · {weekStreak(S)} wk on target</span></div>
        <div className="kpi"><b>{n0(u.toU(cur))}</b><span>{u.WU} lifted this week{prev ? ` · ${cur >= prev ? '+' : ''}${Math.round(((cur - prev) / prev) * 100)}% vs last` : ''}</span></div>
        <div className="kpi"><b>{lw ? u.fmtW(lw.kg) : '—'}</b><span>body weight{lw && fw && wts.length > 1 ? ` · ${lw.kg - fw.kg >= 0 ? '+' : ''}${u.nW(lw.kg - fw.kg)} ${u.WU} since start` : ''}</span></div>
      </div>

      <div className="card">
        <h3>Weekly volume</h3>
        <p className="mut small">Total weight × reps per week, last 8 weeks</p>
        <div className="vb">
          {weeks.map((w, i) => (
            <div key={w.s} className={i === 7 ? 'cur' : ''} title={`${n0(u.toU(w.v))} ${u.WU}`}>
              <span>{w.v ? n0(u.toU(w.v) / 1000) + 'k' : ''}</span>
              <i style={{ height: (w.v / maxV) * 120 }} />
              {fmtDate(w.s).split(' ').slice(1).join(' ')}
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Body weight</h3>
        <WeightChart weights={wts} u={u} />
        <form className="cform" onSubmit={saveWeight}>
          <label>Today's weight ({u.WU})<input name="w" type="number" step="0.1" inputMode="decimal" required /></label>
          <button className="btn">Save</button>
        </form>
      </div>

      <div className="card">
        <h3>Personal records</h3>
        {prs.length ? (
          <table>
            <thead><tr><th>Exercise</th><th className="r">Best set</th><th className="r">Est. 1RM</th></tr></thead>
            <tbody>
              {prs.map(([id, o]) => (
                <tr key={id}><td>{o.name}</td><td className="r">{o.e1 ? `${u.fmtW(o.w)} × ${o.r}` : `${o.r}${EXI[id]?.hold ? ' s' : ' reps'}`}</td><td className="r">{o.e1 ? u.fmtW(o.e1) : '—'}</td></tr>
              ))}
            </tbody>
          </table>
        ) : <p className="mut">Your best lifts appear here after your first logged workout.</p>}
      </div>

      <div className="card">
        <h3>Monthly summary</h3>
        <div className="scroll">
          <table>
            <thead><tr><th>Month</th><th className="r">Sessions</th><th className="r">Minutes</th><th className="r">kcal</th><th className="r">{u.DU}</th></tr></thead>
            <tbody>{months.map((m) => <tr key={m.k}><td>{m.label}</td><td className="r">{m.n}</td><td className="r">{n0(m.m)}</td><td className="r">{n0(m.kcal)}</td><td className="r">{m.dist ? u.toD(m.dist).toFixed(1) : '—'}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3>History</h3>
        {S.logs.length ? S.logs.slice(-15).reverse().map((l) => (
          <div className="note row spread nowrap" key={l.id}>
            <span><b>{l.title}</b><br /><span className="mut small">{fmtDate(l.date)} · {l.dur} min · {n0(l.kcal)} kcal{l.dist ? ` · ${u.toD(l.dist).toFixed(1)} ${u.DU}` : ''}{l.rpe ? ` · effort ${l.rpe}` : ''}{l.ex?.length ? ` · ${l.ex.length} exercises` : ''}</span></span>
            <button className="link" onClick={() => del(l.id)}>Delete</button>
          </div>
        )) : <p className="mut">No workouts logged yet. Your first one is waiting on the Train tab.</p>}
      </div>
    </div>
  );
}

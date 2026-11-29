import { useEffect, useRef, useState } from 'react';
import { D, fmtDate, type Units } from '../lib/util';

/** Body-weight line chart, drawn at the container's real pixel size. */
export function WeightChart({ weights, u }: { weights: { d: string; kg: number }[]; u: Units }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const enough = weights.length >= 2;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [enough]);

  const w = weights.slice(-60);
  if (w.length < 2)
    return <p className="mut chart-empty">Log your weight at least twice to see your trend. Weigh in at the same time of day, ideally in the morning.</p>;

  const { w: W, h: H } = size;
  const ys = w.map((x) => u.toU(x.kg));
  const lo = Math.floor(Math.min(...ys) - 1), hi = Math.ceil(Math.max(...ys) + 1);
  const t0 = D(w[0].d).getTime(), span = Math.max(1, D(w[w.length - 1].d).getTime() - t0);
  const narrow = W < 520, pl = narrow ? 8 : 42, pr = 12, pt = 14, pb = 26;
  const X = (d: string) => pl + ((D(d).getTime() - t0) / span) * (W - pl - pr);
  const Y = (v: number) => pt + ((hi - v) / (hi - lo)) * (H - pt - pb);
  const last = w[w.length - 1];

  return (
    <div className="fig-chart" ref={ref}>
      {W > 0 && (
        <svg width={W} height={H} role="img" aria-label="Body weight over time">
          {!narrow && [lo, (lo + hi) / 2, hi].map((v) => (
            <g key={v}>
              <line x1={pl} x2={W - pr} y1={Y(v)} y2={Y(v)} stroke="var(--line)" />
              <text x={pl - 6} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="var(--mut)">{Math.round(v)}</text>
            </g>
          ))}
          <polyline points={w.map((x, i) => `${X(x.d).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join(' ')} fill="none" stroke="#ff5a26" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          {w.map((x, i) => <circle key={x.d} cx={X(x.d)} cy={Y(ys[i])} r="3.5" fill="#ff5a26" />)}
          <text x={pl} y={H - 6} fontSize="12" fill="var(--mut)">{fmtDate(w[0].d)}</text>
          <text x={W - pr} y={H - 6} fontSize="12" fill="var(--mut)" textAnchor="end">{fmtDate(last.d)} · {u.nW(last.kg)} {u.WU}</text>
        </svg>
      )}
    </div>
  );
}

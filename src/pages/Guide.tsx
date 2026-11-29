import { useState } from 'react';
import { EX, PATTERN_NAMES } from '../data/exercises';
import { eqOK, injOK } from '../engine/training';
import { HowTo } from '../components/ui';
import type { Pattern } from '../lib/types';
import { useReady } from '../store/useApp';

export default function Guide() {
  const S = useReady();
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  return (
    <div className="sec">
      <h1 className="page">Exercise guide</h1>
      <p className="mut">Every movement in your plan, with an animated demo and form cues. Tap a figure to pause it.</p>
      <label>Search<input type="search" value={q} placeholder="e.g. squat, row, plank" autoComplete="off" onChange={(e) => setQ(e.target.value)} /></label>
      {(Object.keys(PATTERN_NAMES) as Pattern[]).map((pt) => {
        const list = EX.filter((e) => e.pat === pt && (!query || e.name.toLowerCase().includes(query)));
        if (!list.length) return null;
        return (
          <section key={pt}>
            <h2 className="gap-top">{PATTERN_NAMES[pt]}</h2>
            {list.map((e) => {
              const safe = injOK(S, e.st), kit = eqOK(S, e);
              return (
                <article className="card" key={e.id}>
                  <div className="exh"><h3>{e.name}</h3>{!(safe && kit) && <span className="pill">{safe ? 'needs other equipment' : 'avoided for your injury'}</span>}</div>
                  <HowTo item={{ id: e.id, name: e.name, kind: 'set' }} />
                </article>
              );
            })}
          </section>
        );
      })}
      <p className="mut small">Illustrations are simplified side views. If an exercise causes sharp pain, stop and get advice from a physio.</p>
    </div>
  );
}

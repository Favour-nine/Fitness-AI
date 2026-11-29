import { useEffect, useRef, useState, type FormEvent } from 'react';
import { askCoach, coachContext, COACH_URL, type ChatMessage } from '../services/coach';
import { useReady } from '../store/useApp';

const STARTERS = [
  "Make today's workout 20 minutes shorter",
  'What should I eat before training?',
  'Why did my plan change?',
  "I'm sore today. What should I do?",
  'Give me a high-protein snack idea',
];

export default function Coach() {
  const S = useReady();
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [chat]);

  const ask = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const history: ChatMessage[] = [...chat, { role: 'user', content: question }];
    setChat([...history, { role: 'assistant', content: '' }]);
    setQ('');
    setBusy(true);
    const show = (t: string) => setChat([...history, { role: 'assistant', content: t }]);
    try {
      const out = await askCoach(history, coachContext(S), show);
      show(out || 'Sorry, I could not answer that.');
    } catch (e) {
      show(e instanceof Error ? e.message : 'Sorry, something went wrong. Please try again.');
    }
    setBusy(false);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); ask(q); };

  return (
    <div className="sec">
      <h1 className="page">Ask your coach</h1>
      <p className="mut">Your coach sees your profile, today's plan and recent workouts. General guidance only — for pain, injury or medical questions, speak to a GP or physio.</p>
      {!COACH_URL ? (
        <div className="card">
          <p>The AI coach is not switched on for this build. Run the coach server and set <code>VITE_API_URL</code> (see the README). Everything else in the app works without it.</p>
        </div>
      ) : (
        <>
          <div className="chat">
            {chat.map((m, i) => <div key={i} className={'msg ' + (m.role === 'user' ? 'u' : 'a')}>{m.content || 'Thinking…'}</div>)}
            <div ref={end} />
          </div>
          {!chat.length && <div className="row gap-bottom">{STARTERS.map((s) => <button key={s} className="chipb" onClick={() => ask(s)}>{s}</button>)}</div>}
          <form className="cform" onSubmit={submit}>
            <label>Message<input value={q} maxLength={600} autoComplete="off" placeholder="Ask about training, food or recovery" disabled={busy} onChange={(e) => setQ(e.target.value)} /></label>
            <button className="btn" disabled={busy}>Send</button>
          </form>
          {chat.length > 0 && !busy && <button className="link" onClick={() => setChat([])}>Start a new chat</button>}
        </>
      )}
    </div>
  );
}

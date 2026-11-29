import { ALG, EQ, INJ } from '../data/options';
import { targets } from '../engine/nutrition';
import { buildWorkout, plannedType, readiness } from '../engine/training';
import type { Ready } from '../lib/types';
import { today } from '../lib/util';

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

/** The coach server's base URL, set at build time. Empty means the chat is turned off. */
export const COACH_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';

const names = (codes: string, list: [string, string][]) => [...(codes || '')].map((c) => list.find((x) => x[0] === c)?.[1]).filter(Boolean).join(', ');

/** A compact summary of the user's plan and history, sent with each question. */
export function coachContext(S: Ready) {
  const p = S.profile, tg = targets(S), t = today(), W = buildWorkout(S, t, plannedType(S, t));
  return [
    `PROFILE: ${p.name}, ${p.age} y, ${p.sex}, ${Math.round(p.cm)} cm, ${p.kg.toFixed(1)} kg${p.bf ? `, ${p.bf}% body fat` : ''}. Goal: ${p.goal}. Experience: ${p.exp}. Activity factor ${p.act}. Trains ${p.days} days/week, ${p.dur} min, at ${p.loc}. Equipment: ${names(p.eq, EQ) || 'bodyweight only'}. Diet: ${p.diet}. Allergies: ${names(p.allergy, ALG) || 'none'}. Avoids: ${p.avoid || 'nothing'}. Injuries: ${names(p.inj, INJ) || 'none'} ${p.injNote}. Medical notes: ${p.med || 'none'}.`,
    `TARGETS: ${tg.kcal} kcal (safe floor ${tg.floor}), protein ${tg.p} g, carbs ${tg.c} g, fat ${tg.f} g. BMR ${tg.bmr}, TDEE ${tg.tdee}.${tg.minor ? ' USER IS UNDER 18: maintenance only.' : ''}`,
    `TODAY (${t}): ${W.title}, ~${W.dur} min. Exercises: ${W.main.map((m) => m.name + (m.sets > 1 ? ` ${m.sets}x${m.repsTxt}` : '')).join('; ') || 'rest'}. Readiness: ${readiness(S, t)?.score ?? 'not checked in'}/15. Volume factor ${(S.volF || 1).toFixed(2)}.`,
    `RECENT LOGS: ${S.logs.slice(-6).map((l) => `${l.date} ${l.title} ${l.dur}min effort ${l.rpe}/10 completion ${l.comp}%`).join(' | ') || 'none yet'}.`,
    `RECENT PLAN CHANGES: ${S.insights.slice(0, 4).map((x) => x.t).join(' | ') || 'none'}.`,
  ].join('\n');
}

/** Streams the coach's reply from the server, calling onText with the full text so far. */
export async function askCoach(messages: ChatMessage[], context: string, onText: (text: string) => void, signal?: AbortSignal) {
  if (!COACH_URL) throw new Error('The coach server is not configured.');
  const res = await fetch(`${COACH_URL}/api/coach`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, context }),
    signal,
  });
  if (res.status === 429) throw new Error('The coach needs a short break — try again in a minute.');
  if (!res.ok || !res.body) throw new Error('Sorry, the coach could not answer just now.');
  const reader = res.body.getReader(), dec = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
    onText(text);
  }
  return text;
}

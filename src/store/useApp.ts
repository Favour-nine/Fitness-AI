import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AppData, Ready } from '../lib/types';
import { addDays, today } from '../lib/util';

export const blankData = (): AppData => ({
  v: 1, updated: 0, profile: null, logs: [], weights: [], prog: {}, volF: 1, kcalAdj: 0, lastAdj: null,
  checkin: {}, override: {}, draft: {}, eaten: {}, extra: {}, water: {}, swap: {}, insights: [],
});

/** Day-keyed scratch data older than 60 days is dropped so storage stays small. */
function prune(S: AppData) {
  const cut = addDays(today(), -60);
  for (const k of ['checkin', 'override', 'draft', 'eaten', 'extra', 'water'] as const)
    for (const d of Object.keys(S[k])) if (d < cut) delete (S[k] as Record<string, unknown>)[d];
  for (const d of Object.keys(S.swap)) if (d.slice(0, 10) < cut) delete S.swap[d];
  if (S.logs.length > 1000) S.logs = S.logs.slice(-1000);
  if (S.weights.length > 600) S.weights = S.weights.slice(-600);
}

interface Store {
  data: AppData;
  /** Apply a change to a copy of the data (the engine functions mutate what they are given). */
  update: (fn: (S: AppData) => void) => void;
  replace: (data: AppData) => void;
  reset: () => void;
}

/**
 * All app data lives in one persisted object. It is stored in localStorage today;
 * swap `storage` for a Supabase/Firebase adapter later to sync across devices.
 */
export const useApp = create<Store>()(
  persist(
    (set) => ({
      data: blankData(),
      update: (fn) =>
        set((s) => {
          const next = structuredClone(s.data);
          fn(next);
          next.updated = Date.now();
          prune(next);
          return { data: next };
        }),
      replace: (data) => set({ data: { ...blankData(), ...data, updated: Date.now() } }),
      reset: () => set({ data: blankData() }),
    }),
    { name: 'fitcoach-ai-v1', storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

/** For pages that only render once a profile exists. */
export const useReady = () => useApp((s) => s.data) as Ready;
export const useUpdate = () => {
  const update = useApp((s) => s.update);
  return (fn: (S: Ready) => void) => update((S) => fn(S as Ready));
};

/* ---------- Transient UI state: toasts and the rest timer ---------- */
interface UI {
  toast: { msg: string; undo?: () => void; id: number } | null;
  restUntil: number;
  showToast: (msg: string, undo?: () => void) => void;
  clearToast: () => void;
  startRest: (sec: number) => void;
  stopRest: () => void;
}
export const useUI = create<UI>()((set) => ({
  toast: null,
  restUntil: 0,
  showToast: (msg, undo) => set({ toast: { msg, undo, id: Date.now() } }),
  clearToast: () => set({ toast: null }),
  startRest: (sec) => set({ restUntil: sec > 0 ? Date.now() + sec * 1000 : 0 }),
  stopRest: () => set({ restUntil: 0 }),
}));

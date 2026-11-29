export type Pattern = 'sq' | 'hi' | 'lu' | 'ph' | 'pv' | 'rh' | 'rv' | 'co' | 'ac' | 'ca';
export type Kind = 'str' | 'hiit' | 'cardio' | 'mob' | 'rec' | 'rest' | 'other';
export type Goal = 'weight' | 'fat' | 'muscle' | 'strength' | 'endurance' | 'general';
export type Diet = 'omni' | 'veg' | 'vegan' | 'pesc' | 'keto' | 'lowcarb';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type Slot = 'b' | 'l' | 'd' | 's';

export interface Exercise {
  id: string;
  name: string;
  pat: Pattern;
  /** Equipment: alternatives split by "|"; every letter in a group is needed. n none, d dumbbells, b barbell, k kettlebell, r bands, p pull-up bar, m machines, e bench */
  eq: string;
  /** Joint stress codes: K knee, S shoulder, B lower back, W wrist, A ankle, H hip, N neck, J jumping */
  st: string;
  lv: number;
  hold: boolean;
}

export interface Meal {
  id: string;
  slot: Slot;
  name: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
  diet: string;
  fl: string;
  al: string;
  ing: string[];
}

export interface Profile {
  name: string;
  age: number;
  sex: 'female' | 'male' | 'other';
  units: 'met' | 'imp';
  cm: number;
  kg: number;
  bf: number;
  act: number;
  goal: Goal;
  exp: Experience;
  loc: 'home' | 'gym' | 'outdoors';
  eq: string;
  dur: number;
  days: number;
  diet: Diet;
  allergy: string;
  avoid: string;
  avoidList: string[];
  inj: string;
  injNote: string;
  med: string;
  start: string;
}

export interface SetLog { r: number; w: number }
export interface ExerciseLog { id: string; name: string; sets: SetLog[] }
export interface WorkoutLog {
  id: string;
  date: string;
  type: string;
  title: string;
  dur: number;
  kcal: number;
  rpe: number;
  comp: number;
  /** kilometres */
  dist: number;
  ex: ExerciseLog[];
  notes?: string;
}

export interface Progression { w: number; last: number[]; d: string; reps?: number }
export interface DraftSet { r?: string; w?: string; done?: boolean }
export interface Draft {
  key: string;
  sets: Record<string, DraftSet[]>;
  cardio: { dist?: string; min?: string };
  checks: Record<string, boolean>;
  rpe: number;
  dur: string;
  kcal: string;
  notes: string;
}
export interface Checkin { sleep?: number; energy?: number; sore?: number }
export interface ExtraFood { n: string; k: number; p: number }
export interface Insight { d: string; t: string }

export interface AppData {
  v: 1;
  updated: number;
  profile: Profile | null;
  logs: WorkoutLog[];
  /** body weight in kg */
  weights: { d: string; kg: number }[];
  prog: Record<string, Progression>;
  volF: number;
  kcalAdj: number;
  lastAdj: string | null;
  checkin: Record<string, Checkin>;
  override: Record<string, string>;
  draft: Record<string, Draft>;
  eaten: Record<string, Partial<Record<Slot, boolean>>>;
  extra: Record<string, ExtraFood[]>;
  water: Record<string, number>;
  swap: Record<string, number>;
  insights: Insight[];
}

/** A profile is guaranteed in every engine call. */
export type Ready = AppData & { profile: Profile };

export interface PlannedItem {
  id: string;
  name: string;
  kind: 'set' | 'cardio' | 'check';
  sets: number;
  lo: number;
  hi: number;
  rest: number;
  hold: boolean;
  weighted: boolean;
  repsTxt: string;
  restTxt: string;
  sugg: string;
  /** suggested load in kg (0 = none) */
  w: number;
  /** minutes, for cardio items */
  target?: number;
}

export interface Workout {
  date: string;
  type: string;
  kind: Kind;
  title: string;
  warm: string[];
  main: PlannedItem[];
  cool: string[];
  notes: string[];
  dur: number;
  deload: boolean;
}

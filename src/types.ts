export type Sport = 'swim' | 'bike' | 'run' | 'strength' | 'mobility';
export type Endurance = 'swim' | 'bike' | 'run';
/** 1 New, 2 Developing, 3 Experienced */
export type Level = 1 | 2 | 3;
/** 1 Easy, 2 Moderate, 3 Hard (threshold or above) */
export type Intensity = 1 | 2 | 3;
/** 0 = no zone (drills, strength, mobility), 1–5 = training zones */
export type Zone = 0 | 1 | 2 | 3 | 4 | 5;

export interface Step {
  zone: Zone;
  text: string;
}

/** One entry in src/data/workouts.json */
export interface Workout {
  id: string;
  sport: Sport;
  /** Easy, Long, Technique, Tempo, Threshold, Intervals, Hills, Brick, Run-walk, Endurance, … */
  type: string;
  name: string;
  minutes: number;
  /** Shown when the athlete's level in this sport is within [min, max]. */
  level: { min: Level; max: Level };
  intensity: Intensity;
  /** Why do this session */
  purpose: string;
  steps: Step[];
  tip?: string;
}

export interface WorkoutLibrary {
  version: number;
  workouts: Workout[];
}

export type Goal = 'Sprint' | 'Olympic' | '70.3' | 'Ironman';

export interface Profile {
  name: string;
  goal: Goal;
  /** Training hours per week, 3–10 */
  hours: number;
  /** Preferred rest day, 0 = Monday … 6 = Sunday */
  rest: number;
  lv: Record<Endurance, Level>;
  /** Test results as typed: run "5:15" /km, ftp "200" W, css "2:05" /100 m */
  thr: { run: string; ftp: string; css: string };
  /** True until the athlete edits the profile the first time */
  example: boolean;
}

export interface PlanItem {
  /** Unique key of this slot in the week */
  k: string;
  /** Workout id */
  w: string;
  done: boolean;
}

export interface Week {
  /** d0 = Monday … d6 = Sunday */
  days: Record<string, PlanItem[]>;
  /** Set on suggested weeks that are not saved yet */
  gen?: boolean;
}

export type EntryStatus = 'done' | 'skipped';

export interface DiaryEntry {
  id: string;
  /** yyyy-mm-dd */
  date: string;
  sport: Sport;
  title: string;
  /** Workout id, when logged from the plan */
  wid?: string;
  plan?: { week: string; day: number; k: string };
  min: number;
  rpe: number;
  /** 0 = not set, 1 awful … 5 great */
  feel: number;
  note: string;
  status: EntryStatus;
  /** Created time, ms */
  ts?: number;
}

/** Everything saved for one athlete */
export interface AppData {
  profile: Profile;
  /** Saved weeks by id, "w2026-11-16" */
  weeks: Record<string, Week>;
  diary: Record<string, DiaryEntry>;
}

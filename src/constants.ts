import type { Endurance, Goal, Profile, Sport } from './types';

export const SPORTS: Sport[] = ['swim', 'bike', 'run', 'strength', 'mobility'];
export const ENDURANCE: Endurance[] = ['swim', 'bike', 'run'];
export const SPORT_LABEL: Record<Sport, string> = {
  swim: 'Swim', bike: 'Bike', run: 'Run', strength: 'Strength', mobility: 'Mobility',
};
export const LEVELS = ['', 'New', 'Developing', 'Experienced'];
export const LEVEL_HINT: Record<Endurance, string[]> = {
  swim: ['', 'Can swim 100–200 m freestyle with rests', 'Can swim 400–1000 m without stopping', 'Swims 1500 m+ regularly'],
  bike: ['', 'Rides now and then, under an hour', 'Rides 1–2 hours comfortably', 'Rides 3 h+ and does intervals'],
  run: ['', 'New or returning, under 20 min without stopping', 'Runs 30–60 min comfortably', 'Runs 60 min+ and does speed work'],
};
export const INTENSITY = ['', 'Easy', 'Moderate', 'Hard'];
export const ZONE_INFO: Record<number, { name: string; rpe: string }> = {
  1: { name: 'Very easy', rpe: 'RPE 1–2' },
  2: { name: 'Easy, can chat', rpe: 'RPE 3–4' },
  3: { name: 'Steady, short sentences', rpe: 'RPE 5–6' },
  4: { name: 'Threshold, a few words', rpe: 'RPE 7–8' },
  5: { name: 'Hard, no talking', rpe: 'RPE 9' },
};
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const GOALS: Goal[] = ['Sprint', 'Olympic', '70.3', 'Ironman'];
export const FEEL = ['', 'awful', 'tired', 'OK', 'good', 'great'];

export const DEFAULT_PROFILE: Profile = {
  name: '', goal: 'Sprint', hours: 5, rest: 4,
  lv: { swim: 1, bike: 2, run: 2 },
  thr: { run: '', ftp: '', css: '' },
  example: true,
};

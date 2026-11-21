import { DAYS, SPORT_LABEL, SPORTS } from './constants';
import { WMAP, WORKOUTS } from './library';
import type { Endurance, Level, PlanItem, Profile, Sport, Week, Workout } from './types';
import { fmtMin, isoWeek, uid } from './util';

/* ---------------- Levels and fit ---------------- */

export function overallLevel(p: Profile): Level {
  const l = p.lv;
  return Math.max(1, Math.round((l.swim + l.bike + l.run) / 3)) as Level;
}

/** Strength and mobility use the average of the three sports. */
export function levelFor(p: Profile, s: Sport): Level {
  return (p.lv[s as Endurance] || overallLevel(p)) as Level;
}

export function fits(p: Profile, x: Workout, lvl?: number): boolean {
  const l = lvl || levelFor(p, x.sport);
  return x.level.min <= l && l <= x.level.max;
}

/* ---------------- Week generator ---------------- */

type Slot = [day: number, sport: Sport, typeKey: string, targetMin: number, cond?: (p: Profile) => boolean];

/** Week templates. "Q" = quality slot, resolved by level. Day 4 (Fri) is swapped with the rest day. */
const TPL: Record<'low' | 'mid' | 'high', Slot[]> = {
  low: [[0, 'mobility', 'Mobility', 15], [1, 'swim', 'Q', 30], [2, 'run', 'Easy', 30], [3, 'bike', 'Endurance', 45], [3, 'strength', 'Strength', 25], [5, 'bike', 'Endurance', 60], [5, 'run', 'Brick', 10, (p) => p.lv.bike >= 2 && p.lv.run >= 2], [6, 'run', 'Long', 45]],
  mid: [[0, 'swim', 'Technique', 35], [0, 'mobility', 'Mobility', 15], [1, 'run', 'Q', 40], [1, 'strength', 'Strength', 30], [2, 'bike', 'Endurance', 60], [3, 'swim', 'Q', 45], [5, 'bike', 'Endurance', 90], [5, 'run', 'Brick', 15], [6, 'run', 'Long', 60]],
  high: [[0, 'swim', 'Technique', 45], [0, 'mobility', 'Mobility', 15], [1, 'run', 'Q', 50], [1, 'strength', 'Strength', 35], [2, 'bike', 'Q', 60], [2, 'swim', 'Endurance', 45], [3, 'run', 'Easy', 45], [4, 'swim', 'Q', 45], [5, 'bike', 'Endurance', 120], [5, 'run', 'Brick', 15], [6, 'run', 'Long', 75], [6, 'mobility', 'Mobility', 15]],
};

const QUALITY: Record<Endurance, (string[] | null)[]> = {
  run: [null, ['Technique', 'Hills'], ['Tempo', 'Hills', 'Threshold'], ['Threshold', 'Intervals']],
  bike: [null, ['Technique'], ['Tempo', 'Threshold'], ['Threshold', 'Intervals']],
  swim: [null, ['Technique'], ['Threshold', 'Endurance'], ['Threshold', 'Speed']],
};

function resolveTypes(p: Profile, sport: Sport, key: string): string[] {
  const lvl = levelFor(p, sport);
  if (key === 'Q') return QUALITY[sport as Endurance][lvl] || [];
  if (key === 'Easy' && sport === 'run' && lvl === 1) return ['Run-walk', 'Easy'];
  return [key];
}

function pickWorkout(p: Profile, sport: Sport, types: string[], target: number, used: Set<string>, seed: number): Workout | null {
  const lvl = levelFor(p, sport);
  let c = WORKOUTS.filter((x) => x.sport === sport && types.includes(x.type) && fits(p, x, lvl) && !used.has(x.id));
  if (!c.length) c = WORKOUTS.filter((x) => x.sport === sport && fits(p, x, lvl) && !used.has(x.id) && x.intensity <= 2 && x.type !== 'Brick');
  if (!c.length) return null;
  c.sort((a, b) => Math.abs(a.minutes - target) - Math.abs(b.minutes - target));
  const best = Math.abs(c[0].minutes - target);
  const top = c.filter((x) => Math.abs(x.minutes - target) <= best + 10);
  return top[seed % top.length];
}

/** Builds a suggested week. Same profile + same week + same shift = same plan. */
export function generateWeek(p: Profile, monday: Date, shift = 0): Week {
  const tpl = p.hours <= 4 ? TPL.low : p.hours <= 6 ? TPL.mid : TPL.high;
  const seed = isoWeek(monday) + shift;
  const used = new Set<string>();
  const days: Record<string, PlanItem[]> = {};
  for (let i = 0; i < 7; i++) days['d' + i] = [];
  const mapDay = (d: number) => (d === 4 ? p.rest : d === p.rest ? 4 : d);
  const base = tpl.reduce((t, r) => t + (r[4] && !r[4](p) ? 0 : r[3]), 0);
  const f = Math.min(1.2, (p.hours * 60 * 0.9) / base);
  tpl.forEach(([day, sport, key, min, cond], n) => {
    if (cond && !cond(p)) return;
    const target = sport === 'mobility' || key === 'Brick' ? min : min * f;
    const wo = pickWorkout(p, sport, resolveTypes(p, sport, key), target, used, seed + n);
    if (wo) {
      used.add(wo.id);
      days['d' + mapDay(day)].push({ k: uid(), w: wo.id, done: false });
    }
  });
  return { days, gen: true };
}

export const dayItems = (wk: Week, i: number): PlanItem[] => (wk.days && wk.days['d' + i]) || [];

/* ---------------- Week analysis ---------------- */

export interface WeekAnalysis {
  bySport: Record<Sport, number>;
  total: number;
  hard: number;
  sessions: number;
  done: number;
  warnings: string[];
}

export function analyse(p: Profile, wk: Week): WeekAnalysis {
  const bySport = Object.fromEntries(SPORTS.map((s) => [s, 0])) as Record<Sport, number>;
  let total = 0, hard = 0, sessions = 0, done = 0;
  const hardDays: boolean[] = [];
  const restDays: number[] = [];
  for (let i = 0; i < 7; i++) {
    let dayHard = false, active = false;
    dayItems(wk, i).forEach((it) => {
      const x = WMAP[it.w];
      if (!x) return;
      bySport[x.sport] += x.minutes;
      total += x.minutes;
      sessions++;
      if (it.done) done++;
      if (x.intensity === 3) { hard++; dayHard = true; }
      if (x.sport !== 'mobility') active = true;
    });
    hardDays.push(dayHard);
    if (!active) restDays.push(i);
  }
  const warnings: string[] = [];
  for (let i = 0; i < 6; i++)
    if (hardDays[i] && hardDays[i + 1]) warnings.push(`Hard sessions on ${DAYS[i]} and ${DAYS[i + 1]}. Make one of them easy so you recover.`);
  const lvl = overallLevel(p);
  const maxHard = lvl === 1 ? 1 : lvl === 2 ? 2 : 3;
  if (hard > maxHard) warnings.push(`${hard} hard sessions this week. At your level, ${maxHard === 1 ? 'one is' : maxHard + ' are'} plenty.`);
  if (total > p.hours * 60 * 1.15) warnings.push(`Planned ${fmtMin(total)}, more than the ${p.hours} h you have available.`);
  (['swim', 'bike', 'run'] as const).forEach((s) => {
    if (!bySport[s] && sessions) warnings.push(`No ${SPORT_LABEL[s].toLowerCase()} session this week.`);
  });
  if (!restDays.length && sessions) warnings.push('No rest day. One day off (or mobility only) helps you absorb the training.');
  return { bySport, total, hard, sessions, done, warnings };
}

/* ---------------- Pairing suggestions ---------------- */

export type PairGroup = [title: string, list: Workout[], note: string];

export function pairs(p: Profile, x: Workout): PairGroup[] {
  const pool = (f: (y: Workout) => boolean) => WORKOUTS.filter((y) => y.id !== x.id && fits(p, y) && f(y));
  const near = (arr: Workout[], n: number, t: number) =>
    arr.sort((a, b) => Math.abs(a.minutes - t) - Math.abs(b.minutes - t)).slice(0, n);
  const end = (y: Workout) => ['swim', 'bike', 'run'].includes(y.sport);
  const heavy = x.intensity === 3 || x.type === 'Long' || x.minutes >= 90;
  let same: Workout[] = [], sameNote = '';
  if (x.sport === 'bike' && x.type !== 'Easy' && x.type !== 'Technique') {
    same = near(pool((y) => y.type === 'Brick' && y.sport === 'run'), 2, 15);
    sameNote = 'Run straight off the bike. This is a brick, and it trains the feeling of the bike-to-run transition.';
  } else if (x.sport === 'run' && x.type === 'Brick') {
    same = near(pool((y) => y.sport === 'bike' && y.intensity <= 2 && y.type !== 'Easy' && y.type !== 'Technique'), 2, 60);
    sameNote = 'Ride one of these first, then go straight into this run.';
  } else if (x.sport === 'run' && x.intensity === 3) {
    same = near(pool((y) => y.sport === 'mobility' && /run/i.test(y.name)), 1, 15);
    sameNote = 'Keep the rest of the day light. Some mobility in the evening is enough.';
  } else if (x.sport === 'run') {
    same = near(pool((y) => y.sport === 'strength'), 1, 30).concat(near(pool((y) => y.sport === 'mobility' && /run/i.test(y.name)), 1, 15));
    sameNote = 'Strength fits well after easy running. It keeps hard days hard and easy days easy.';
  } else if (x.sport === 'swim') {
    same = near(pool((y) => y.sport === 'mobility' && /shoulder/i.test(y.name)), 1, 15).concat(near(pool((y) => y.sport === 'strength' && /swim|core/i.test(y.name)), 1, 25));
    sameNote = 'Shoulder mobility and upper-body strength suit a swim day.';
  } else if (x.sport === 'bike') {
    same = near(pool((y) => y.sport === 'mobility' && /cycl/i.test(y.name)), 1, 15).concat(near(pool((y) => y.sport === 'strength' && /core/i.test(y.name)), 1, 20));
    sameNote = 'An easy ride leaves room for mobility or core work.';
  } else if (x.sport === 'strength') {
    same = near(pool((y) => end(y) && y.intensity === 1 && y.type !== 'Brick'), 2, 40);
    sameNote = 'Do the endurance session first and the strength after it, ideally on an easy day.';
  } else {
    same = near(pool((y) => end(y) && y.intensity === 1 && y.type !== 'Brick'), 2, 35);
    sameNote = 'Mobility fits after any easy session.';
  }
  let before: Workout[], beforeNote: string, after: Workout[], afterNote: string;
  if (heavy) {
    before = near(pool((y) => end(y) && y.sport !== x.sport && y.intensity === 1 && y.type !== 'Brick'), 2, 35);
    beforeNote = 'Keep the day before easy, so you start this session fresh.';
    after = near(pool((y) => (y.sport === 'swim' || y.sport === 'bike') && y.sport !== x.sport && y.intensity === 1 && y.type !== 'Brick'), 1, 30)
      .concat(near(pool((y) => y.sport === 'mobility'), 1, 20));
    afterNote = 'Recover with low-impact movement: an easy swim or spin, and some mobility.';
  } else {
    before = near(pool((y) => end(y) && y.sport !== x.sport && y.intensity <= 2 && y.type !== 'Brick' && y.type !== 'Long'), 2, 45);
    beforeNote = 'Another sport the day before spreads the load across your body.';
    let q = pool((y) => end(y) && y.sport !== x.sport && y.type !== 'Brick' && y.type !== 'Long' && (y.intensity === 3 || y.type === 'Tempo'));
    if (!q.length) q = pool((y) => end(y) && y.sport !== x.sport && (y.type === 'Technique' || y.type === 'Hills'));
    after = near(q, 2, 45);
    afterNote = 'This session costs little, so the next day can hold a key workout in another sport.';
  }
  return ([['Same day', same, sameNote], ['Day before', before, beforeNote], ['Day after', after, afterNote]] as PairGroup[]).filter((g) => g[1].length);
}

/* ---------------- Swap ---------------- */

/** Best replacement for a planned workout: same sport and type, prefers ones not already in the week, closest duration. */
export function swapCandidate(p: Profile, wk: Week, current: Workout): Workout | null {
  const used = new Set<string>();
  for (let i = 0; i < 7; i++) dayItems(wk, i).forEach((z) => used.add(z.w));
  let c = WORKOUTS.filter((y) => y.sport === current.sport && y.type === current.type && y.id !== current.id && fits(p, y));
  if (!c.length) c = WORKOUTS.filter((y) => y.sport === current.sport && y.intensity === current.intensity && y.id !== current.id && fits(p, y) && y.type !== 'Brick');
  if (!c.length) return null;
  c.sort((a, b) => (+used.has(a.id) - +used.has(b.id)) || Math.abs(a.minutes - current.minutes) - Math.abs(b.minutes - current.minutes));
  return c[0];
}

/** Other workouts of the same type, for the workout sheet. */
export function alternatives(p: Profile, x: Workout, fitOnly: boolean): Workout[] {
  return WORKOUTS.filter((y) => y.id !== x.id && y.sport === x.sport && y.type === x.type && (!fitOnly || fits(p, y))).sort((a, b) => a.minutes - b.minutes);
}

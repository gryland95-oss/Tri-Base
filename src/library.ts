import raw from './data/workouts.json';
import { SPORTS } from './constants';
import type { Workout, WorkoutLibrary } from './types';

/**
 * Checks the workout data file and returns a list of problems (empty = OK).
 * Runs in the tests, so a broken edit to workouts.json fails the build.
 */
export function validateLibrary(lib: WorkoutLibrary): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  if (!Array.isArray(lib.workouts)) return ['"workouts" must be a list'];
  lib.workouts.forEach((w, n) => {
    const at = `workout ${n + 1} (${w && w.id})`;
    if (!w.id || typeof w.id !== 'string') errors.push(`${at}: missing id`);
    else if (ids.has(w.id)) errors.push(`${at}: duplicate id`);
    ids.add(w.id);
    if (!SPORTS.includes(w.sport)) errors.push(`${at}: unknown sport "${w.sport}"`);
    if (!w.type) errors.push(`${at}: missing type`);
    if (!w.name) errors.push(`${at}: missing name`);
    if (!(w.minutes > 0)) errors.push(`${at}: minutes must be above 0`);
    if (![1, 2, 3].includes(w.intensity)) errors.push(`${at}: intensity must be 1, 2 or 3`);
    if (!w.level || ![1, 2, 3].includes(w.level.min) || ![1, 2, 3].includes(w.level.max) || w.level.min > w.level.max)
      errors.push(`${at}: level must be {min, max} with 1 ≤ min ≤ max ≤ 3`);
    if (!w.purpose) errors.push(`${at}: missing purpose`);
    if (!Array.isArray(w.steps) || !w.steps.length) errors.push(`${at}: needs at least one step`);
    else w.steps.forEach((s, i) => {
      if (![0, 1, 2, 3, 4, 5].includes(s.zone)) errors.push(`${at}, step ${i + 1}: zone must be 0–5`);
      if (!s.text) errors.push(`${at}, step ${i + 1}: missing text`);
    });
  });
  return errors;
}

const library = raw as unknown as WorkoutLibrary;

export const WORKOUTS: Workout[] = library.workouts;
export const WMAP: Record<string, Workout> = Object.fromEntries(WORKOUTS.map((x) => [x.id, x]));

if (import.meta.env.DEV) {
  const errs = validateLibrary(library);
  if (errs.length) console.error('workouts.json has problems:\n' + errs.join('\n'));
}

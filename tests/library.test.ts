import { describe, expect, it } from 'vitest';
import raw from '../src/data/workouts.json';
import { WORKOUTS, validateLibrary } from '../src/library';
import type { WorkoutLibrary } from '../src/types';

describe('workouts.json', () => {
  it('has no errors', () => {
    expect(validateLibrary(raw as unknown as WorkoutLibrary)).toEqual([]);
  });

  it('has the 58 prototype workouts', () => {
    const count = (s: string) => WORKOUTS.filter((w) => w.sport === s).length;
    expect(WORKOUTS.length).toBe(58);
    expect([count('run'), count('bike'), count('swim'), count('strength'), count('mobility')]).toEqual([20, 15, 12, 6, 5]);
  });

  it('catches common mistakes', () => {
    const bad = {
      version: 1,
      workouts: [
        { id: 'x', sport: 'rowing', type: 'Easy', name: 'A', minutes: 30, level: { min: 2, max: 1 }, intensity: 4, purpose: 'p', steps: [{ zone: 7, text: 't' }] },
        { id: 'x', sport: 'run', type: '', name: '', minutes: 0, level: { min: 1, max: 1 }, intensity: 1, purpose: '', steps: [] },
      ],
    } as unknown as WorkoutLibrary;
    const errs = validateLibrary(bad).join('\n');
    for (const m of ['unknown sport', 'level must be', 'intensity must be', 'zone must be', 'duplicate id', 'missing type', 'minutes must be', 'at least one step'])
      expect(errs).toContain(m);
  });
});

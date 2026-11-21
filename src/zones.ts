import type { Profile, Sport } from './types';
import { pace, parsePace } from './util';

/**
 * Personal target for a zone, from the athlete's test results.
 * Run: % of threshold pace. Bike: % of FTP. Swim: seconds relative to CSS.
 * Returns null when there is no test result (the app then shows feel/RPE only).
 */
export function zoneTarget(thr: Profile['thr'], sport: Sport, z: number): string | null {
  if (sport === 'run') {
    const T = parsePace(thr.run);
    if (!T) return null;
    const r = ({ 1: [T * 1.29, null], 2: [T * 1.14, T * 1.29], 3: [T * 1.06, T * 1.13], 4: [T * 0.99, T * 1.05], 5: [null, T * 0.99] } as Record<number, (number | null)[]>)[z];
    if (!r) return null;
    if (r[1] === null) return 'slower than ' + pace(r[0]!) + ' /km';
    if (r[0] === null) return 'faster than ' + pace(r[1]) + ' /km';
    return pace(r[0]) + '–' + pace(r[1]) + ' /km';
  }
  if (sport === 'bike') {
    const F = +thr.ftp;
    if (!F) return null;
    const r = ({ 1: [0, 0.55], 2: [0.56, 0.75], 3: [0.76, 0.9], 4: [0.91, 1.05], 5: [1.06, 1.2] } as Record<number, number[]>)[z];
    if (!r) return null;
    return r[0] === 0 ? 'under ' + Math.round(F * r[1]) + ' W' : Math.round(F * r[0]) + '–' + Math.round(F * r[1]) + ' W';
  }
  if (sport === 'swim') {
    const C = parsePace(thr.css);
    if (!C) return null;
    const r = ({ 1: [C + 15, null], 2: [C + 8, C + 14], 3: [C + 4, C + 7], 4: [C - 1, C + 3], 5: [null, C - 2] } as Record<number, (number | null)[]>)[z];
    if (!r) return null;
    if (r[1] === null) return 'slower than ' + pace(r[0]!) + ' /100 m';
    if (r[0] === null) return pace(r[1]) + ' /100 m or faster';
    return pace(r[0]) + '–' + pace(r[1]) + ' /100 m';
  }
  return null;
}

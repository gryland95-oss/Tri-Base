/**
 * The ported planner must give the same results as the v0.1 prototype.
 * tests/fixtures/prototype-parity.json was recorded by running the prototype's
 * own code over every level combination, several hour budgets, rest days and weeks.
 * When the planning logic is changed on purpose (Phase 2), delete this test.
 */
import { describe, expect, it } from 'vitest';
import fixture from './fixtures/prototype-parity.json';
import { analyse, generateWeek, pairs } from '../src/planner';
import { normProfile } from '../src/storage/store';
import { WMAP } from '../src/library';
import { parseYmd } from '../src/util';
import type { Level } from '../src/types';

type Lv = { swim: Level; bike: Level; run: Level };
const fx = fixture as unknown as {
  weeks: { profile: { hours: number; rest: number; lv: Lv }; monday: string; shift: number; days: Record<string, string[]>; analysis: { bySport: Record<string, number>; total: number; hard: number; sessions: number; warnings: string[] } }[];
  pairs: { lv: Lv; id: string; groups: [string, string[], string][] }[];
};

describe('week builder matches the prototype', () => {
  it(`gives the same ${fx.weeks.length} weeks`, () => {
    let mismatches = 0;
    for (const c of fx.weeks) {
      const p = normProfile({ ...c.profile, example: false });
      const wk = generateWeek(p, parseYmd(c.monday), c.shift);
      const days: Record<string, string[]> = {};
      for (let i = 0; i < 7; i++) days['d' + i] = wk.days['d' + i].map((it) => it.w);
      const a = analyse(p, wk);
      const got = { days, analysis: { bySport: a.bySport, total: a.total, hard: a.hard, sessions: a.sessions, warnings: a.warnings } };
      try {
        expect(got).toEqual({ days: c.days, analysis: c.analysis });
      } catch (e) {
        if (++mismatches <= 3) console.error(JSON.stringify(c.profile), c.monday, c.shift, e);
      }
    }
    expect(mismatches).toBe(0);
  });
});

describe('"Fits well with" matches the prototype', () => {
  it(`gives the same ${fx.pairs.length} suggestion sets`, () => {
    let mismatches = 0;
    for (const c of fx.pairs) {
      const p = normProfile({ lv: c.lv, example: false });
      const got = pairs(p, WMAP[c.id]).map(([t, l, n]) => [t, l.map((y) => y.id), n]);
      if (JSON.stringify(got) !== JSON.stringify(c.groups) && ++mismatches <= 3) console.error(c.id, JSON.stringify(c.lv), got, c.groups);
    }
    expect(mismatches).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';
import { parsePace } from '../src/util';
import { zoneTarget } from '../src/zones';

describe('pace input', () => {
  it('accepts colon, full stop and comma (Norwegian keypad)', () => {
    expect(parsePace('5:15')).toBe(315);
    expect(parsePace('5.15')).toBe(315);
    expect(parsePace('5,15')).toBe(315);
    expect(parsePace(' 1:55 ')).toBe(115);
  });
  it('rejects things that are not a pace', () => {
    for (const s of ['', '515', '5:7', '5:75', 'abc', '5:15:00']) expect(parsePace(s)).toBeNull();
  });
  it('gives zone targets from a comma pace', () => {
    expect(zoneTarget({ run: '5,00', ftp: '', css: '' }, 'run', 4)).toBe('4:57–5:15 /km');
  });
});

import { describe, expect, it } from 'vitest';
import { memoryKV } from '../src/storage/kv';
import type { KeyValue } from '../src/storage/kv';
import { KEYS, SCHEMA_VERSION, createStore } from '../src/storage/store';
import type { DiaryEntry, Week } from '../src/types';

const entry = (id: string, date = '2026-11-18'): DiaryEntry => ({ id, date, sport: 'run', title: 'Easy run', min: 40, rpe: 3, feel: 4, note: '', status: 'done' });
const week: Week = { days: { d0: [{ k: 'a', w: 'r1', done: false }], d1: [], d2: [], d3: [], d4: [], d5: [], d6: [] }, gen: true };

describe('storage', () => {
  it('starts with the example profile and nothing saved', async () => {
    const kv = memoryKV();
    const d = await createStore(kv).load();
    expect(d.profile.example).toBe(true);
    expect(d.profile.lv).toEqual({ swim: 1, bike: 2, run: 2 });
    expect(d.weeks).toEqual({});
    expect(d.diary).toEqual({});
    expect(kv.data[KEYS.schema]).toBe(String(SCHEMA_VERSION));
  });

  it('saves and loads profile, weeks and diary', async () => {
    const kv = memoryKV();
    const s = createStore(kv);
    await s.load();
    const d = await s.load();
    await s.saveProfile({ ...d.profile, name: 'Kari', hours: 7, example: false });
    await s.saveWeek('w2026-11-16', week);
    await s.saveEntry(entry('e1'));
    await s.saveEntry(entry('e2'));
    await s.deleteEntry('e1');

    const again = await createStore(kv).load();
    expect(again.profile.name).toBe('Kari');
    expect(again.profile.hours).toBe(7);
    expect(again.weeks['w2026-11-16'].days.d0[0].w).toBe('r1');
    expect(again.weeks['w2026-11-16'].gen).toBeUndefined();
    expect(Object.keys(again.diary)).toEqual(['e2']);
  });

  it('fills in profile fields missing from older saves', async () => {
    const kv = memoryKV({ [KEYS.profile]: JSON.stringify({ name: 'Ola', lv: { run: 3 } }) });
    const d = await createStore(kv).load();
    expect(d.profile.lv).toEqual({ swim: 1, bike: 2, run: 3 });
    expect(d.profile.thr).toEqual({ run: '', ftp: '', css: '' });
  });

  it('survives damaged data', async () => {
    const kv = memoryKV({ [KEYS.weeks]: '{not json', [KEYS.diary]: '' });
    const d = await createStore(kv).load();
    expect(d.weeks).toEqual({});
  });

  it('refuses data from a newer app version instead of overwriting it', async () => {
    const kv = memoryKV({ [KEYS.schema]: String(SCHEMA_VERSION + 1) });
    await expect(createStore(kv).load()).rejects.toThrow(/newer version/);
  });

  it('keeps the newest write when saves finish out of order', async () => {
    // A slow first write must not overwrite the second one.
    const data: Record<string, string> = {};
    let n = 0;
    const slow: KeyValue = {
      async get(k) { return data[k] ?? null; },
      async set(k, v) { const delay = n++ === 0 ? 30 : 0; await new Promise((r) => setTimeout(r, delay)); data[k] = v; },
      async remove(k) { delete data[k]; },
    };
    const s = createStore(slow);
    const a = s.saveEntry(entry('e1'));
    const b = s.saveEntry(entry('e2'));
    await Promise.all([a, b]);
    expect(Object.keys(JSON.parse(data[KEYS.diary]))).toEqual(['e1', 'e2']);
  });

  it('exports and imports a backup', async () => {
    const s = createStore(memoryKV());
    await s.load();
    await s.saveEntry(entry('e9'));
    const json = await s.exportAll();
    const other = createStore(memoryKV());
    const d = await other.importAll(json);
    expect(Object.keys(d.diary)).toEqual(['e9']);
    await expect(other.importAll('{"x":1}')).rejects.toThrow(/not a Tri Base backup/);
  });
});

import { DEFAULT_PROFILE } from '../constants';
import type { AppData, DiaryEntry, Profile, Week } from '../types';
import { clone } from '../util';
import type { KeyValue } from './kv';

/**
 * What the rest of the app uses to load and save. The screens never touch
 * storage directly, so Phase 5 can add account sync behind this interface
 * without changing them.
 */
export interface Store {
  load(): Promise<AppData>;
  saveProfile(p: Profile): Promise<void>;
  saveWeek(id: string, week: Week): Promise<void>;
  saveEntry(e: DiaryEntry): Promise<void>;
  deleteEntry(id: string): Promise<void>;
  /** Everything as one JSON string (backup, and moving data between devices later) */
  exportAll(): Promise<string>;
  /** Replaces all saved data with a backup made by exportAll */
  importAll(json: string): Promise<AppData>;
}

/** Bump when the saved shape changes, and add a step to MIGRATIONS. */
export const SCHEMA_VERSION = 1;

export const KEYS = {
  schema: 'tribase/schema',
  profile: 'tribase/profile',
  weeks: 'tribase/weeks',
  diary: 'tribase/diary',
} as const;

/** MIGRATIONS[n] upgrades saved data from version n to n+1. */
const MIGRATIONS: Record<number, (d: AppData) => AppData> = {};

export function normProfile(p?: Partial<Profile> | null): Profile {
  const d = clone(DEFAULT_PROFILE);
  p = p || {};
  return { ...d, ...p, lv: { ...d.lv, ...(p.lv || {}) }, thr: { ...d.thr, ...(p.thr || {}) } };
}

export function emptyData(): AppData {
  return { profile: normProfile(), weeks: {}, diary: {} };
}

function parse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function createStore(kv: KeyValue): Store {
  // Writes to the same key run one after another, so a slow save can never
  // overwrite a newer one.
  const queues: Record<string, Promise<void>> = {};
  const serial = (key: string, fn: () => Promise<void>) => {
    const next = (queues[key] || Promise.resolve()).catch(() => {}).then(fn);
    queues[key] = next;
    return next;
  };

  // In-memory copies of the collections, so saving one week or entry
  // doesn't need a read first.
  let weeks: Record<string, Week> = {};
  let diary: Record<string, DiaryEntry> = {};

  const writeWeeks = () => serial(KEYS.weeks, () => kv.set(KEYS.weeks, JSON.stringify(weeks)));
  const writeDiary = () => serial(KEYS.diary, () => kv.set(KEYS.diary, JSON.stringify(diary)));

  async function writeAll(d: AppData) {
    weeks = clone(d.weeks);
    diary = clone(d.diary);
    await Promise.all([
      serial(KEYS.profile, () => kv.set(KEYS.profile, JSON.stringify(d.profile))),
      writeWeeks(),
      writeDiary(),
      serial(KEYS.schema, () => kv.set(KEYS.schema, String(SCHEMA_VERSION))),
    ]);
  }

  function migrate(d: AppData, from: number): AppData {
    for (let v = from; v < SCHEMA_VERSION; v++) if (MIGRATIONS[v]) d = MIGRATIONS[v](d);
    return d;
  }

  return {
    async load() {
      const [schemaRaw, p, w, e] = await Promise.all([
        kv.get(KEYS.schema), kv.get(KEYS.profile), kv.get(KEYS.weeks), kv.get(KEYS.diary),
      ]);
      let data: AppData = {
        profile: normProfile(parse<Partial<Profile> | null>(p, null)),
        weeks: parse(w, {}),
        diary: parse(e, {}),
      };
      const schema = schemaRaw ? +schemaRaw : SCHEMA_VERSION;
      if (schema > SCHEMA_VERSION) throw new Error('Saved data is from a newer version of Tri Base. Update the app.');
      if (schema < SCHEMA_VERSION) {
        data = migrate(data, schema);
        await writeAll(data);
      } else if (!schemaRaw) {
        await serial(KEYS.schema, () => kv.set(KEYS.schema, String(SCHEMA_VERSION)));
      }
      weeks = clone(data.weeks);
      diary = clone(data.diary);
      return data;
    },
    saveProfile(p) {
      const data = JSON.stringify(p);
      return serial(KEYS.profile, () => kv.set(KEYS.profile, data));
    },
    saveWeek(id, week) {
      const w = clone(week);
      delete w.gen;
      weeks[id] = w;
      return writeWeeks();
    },
    saveEntry(e) {
      diary[e.id] = clone(e);
      return writeDiary();
    },
    deleteEntry(id) {
      delete diary[id];
      return writeDiary();
    },
    async exportAll() {
      const p = parse<Partial<Profile> | null>(await kv.get(KEYS.profile), null);
      return JSON.stringify({ app: 'tri-base', schema: SCHEMA_VERSION, exported: new Date().toISOString(), profile: normProfile(p), weeks, diary }, null, 2);
    },
    async importAll(json) {
      const d = JSON.parse(json);
      if (!d || d.app !== 'tri-base') throw new Error('This is not a Tri Base backup.');
      if ((d.schema || 1) > SCHEMA_VERSION) throw new Error('This backup is from a newer version of Tri Base.');
      const data = migrate({ profile: normProfile(d.profile), weeks: d.weeks || {}, diary: d.diary || {} }, d.schema || 1);
      await writeAll(data);
      return data;
    },
  };
}

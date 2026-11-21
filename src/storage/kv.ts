import { Preferences } from '@capacitor/preferences';

/** Minimal key-value store. Everything the app saves goes through one of these. */
export interface KeyValue {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

/**
 * On-device storage via Capacitor Preferences.
 * iOS app: UserDefaults. Android app: SharedPreferences. Web/PWA: localStorage.
 * Native storage is not cleared by the OS the way web storage can be, which is
 * why the store builds use this instead of localStorage directly.
 */
export const deviceKV: KeyValue = {
  async get(key) {
    return (await Preferences.get({ key })).value;
  },
  async set(key, value) {
    await Preferences.set({ key, value });
  },
  async remove(key) {
    await Preferences.remove({ key });
  },
};

/** In-memory store for tests. */
export function memoryKV(initial: Record<string, string> = {}): KeyValue & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    async get(key) {
      return key in data ? data[key] : null;
    },
    async set(key, value) {
      data[key] = value;
    },
    async remove(key) {
      delete data[key];
    },
  };
}

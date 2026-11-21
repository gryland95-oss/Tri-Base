import { generateWeek } from './planner';
import { normProfile } from './storage/store';
import type { Store } from './storage/store';
import type { DiaryEntry, Profile, Week } from './types';
import { $, addDays, clone, mondayOf, ymd } from './util';

export type View = 'week' | 'workouts' | 'diary' | 'profile';
export const VIEWS: View[] = ['week', 'workouts', 'diary', 'profile'];

export type Sheet =
  | { type: 'workout'; w: string; day: number | null; k: string | null }
  | { type: 'log'; isNew: boolean; entry: DiaryEntry };

export interface LibFilter {
  sport: string;
  type: string;
  dur: string;
  fit: boolean;
  q: string;
  sort: 'short' | 'long' | 'easy' | 'hard';
}

export const state = {
  view: 'week' as View,
  weekOffset: 0,
  profile: normProfile() as Profile,
  /** Saved weeks */
  weeks: {} as Record<string, Week>,
  /** Suggested (unsaved) weeks, rebuilt when the profile changes */
  gen: {} as Record<string, Week>,
  diary: {} as Record<string, DiaryEntry>,
  lib: { sport: 'all', type: 'all', dur: 'all', fit: true, q: '', sort: 'short' } as LibFilter,
  pick: null as { day: number } | null,
  sheet: null as Sheet | null,
  regen: 0,
};

/* ---------------- Weeks ---------------- */

export const weekId = (monday: Date) => 'w' + ymd(monday);
export const viewMonday = () => addDays(mondayOf(new Date()), state.weekOffset * 7);

export function getWeek(monday: Date): Week {
  const id = weekId(monday);
  if (state.weeks[id]) return state.weeks[id];
  if (!state.gen[id]) state.gen[id] = generateWeek(state.profile, monday);
  return state.gen[id];
}

/** Change a week. A suggested week becomes a saved one on its first edit. */
export function editWeek(monday: Date, fn: (wk: Week) => void) {
  const id = weekId(monday);
  const wk = clone(getWeek(monday));
  delete wk.gen;
  fn(wk);
  state.weeks[id] = wk;
  delete state.gen[id];
  persistWeek(id);
}

/* ---------------- Saving ---------------- */

let store: Store;
export function useStore(s: Store) {
  store = s;
}

let toastT: ReturnType<typeof setTimeout> | undefined;
export function toast(t: string) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = t;
  el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.hidden = true), 2800);
}

function setSync(t: string) {
  const el = $('#sync');
  if (el) el.textContent = t;
}

function guard(p: Promise<void>) {
  p.then(
    () => setSync('Saved on this device'),
    (err) => {
      console.error(err);
      setSync('Not saved');
      toast('Could not save that change. Try again.');
    },
  );
}

export const persistProfile = () => guard(store.saveProfile(clone(state.profile)));
export const persistWeek = (id: string) => guard(store.saveWeek(id, state.weeks[id]));
export const persistEntry = (id: string) => guard(store.saveEntry(state.diary[id]));
export function removeEntry(id: string) {
  delete state.diary[id];
  guard(store.deleteEntry(id));
}

let profTimer: ReturnType<typeof setTimeout> | undefined;
export function persistProfileSoon() {
  clearTimeout(profTimer);
  profTimer = setTimeout(persistProfile, 600);
}
/** Save a pending profile edit right away (app going to background). */
export function flushProfile() {
  if (profTimer) {
    clearTimeout(profTimer);
    profTimer = undefined;
    persistProfile();
  }
}

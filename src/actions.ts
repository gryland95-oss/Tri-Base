import { DAYS_LONG, SPORT_LABEL } from './constants';
import { WMAP } from './library';
import { analyse, dayItems, generateWeek, swapCandidate } from './planner';
import {
  VIEWS, editWeek, getWeek, persistEntry, removeEntry, state, toast, viewMonday, weekId,
} from './state';
import type { View } from './state';
import type { EntryStatus, Sport } from './types';
import { $, clone, isoWeek, mondayOf, parseYmd, uid, ymd } from './util';
import { readProfile } from './ui/profile';
import { go, render } from './ui/render';
import { closeSheet, newEntryFrom, openSheet, renderSheet } from './ui/sheets';
import { libList } from './ui/workouts';

function findItem(day: string | number, k: string) {
  return dayItems(getWeek(viewMonday()), +day).find((it) => it.k === k);
}

const val = (id: string) => $<HTMLInputElement>('#' + id)?.value ?? '';

function onClick(ev: MouseEvent) {
  const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!b) return;
  const d = b.dataset as Record<string, string>;
  const mon = viewMonday();
  switch (d.act) {
    case 'nav':
      closeSheet();
      go(d.v as View);
      break;
    case 'wk-prev': state.weekOffset--; render(); break;
    case 'wk-next': state.weekOffset++; render(); break;
    case 'wk-today': state.weekOffset = 0; render(); break;
    case 'regen': {
      const id = weekId(mon);
      if (state.weeks[id] && analyse(state.profile, state.weeks[id]).done) {
        toast('This week has logged sessions. Untick them first to replace the plan.');
        break;
      }
      state.regen++;
      const wk = generateWeek(state.profile, mon, state.regen * 7 + 3);
      delete wk.gen;
      editWeek(mon, (w) => { w.days = wk.days; });
      render();
      toast('New week suggested and saved.');
      break;
    }
    case 'add':
      state.pick = { day: +d.day };
      state.lib.fit = true;
      go('workouts');
      break;
    case 'pick-cancel':
      state.pick = null;
      go('week');
      break;
    case 'pick': {
      if (!state.pick) break;
      const day = state.pick.day;
      editWeek(mon, (wk) => { wk.days['d' + day] = dayItems(wk, day).concat([{ k: uid(), w: d.w, done: false }]); });
      state.pick = null;
      go('week');
      toast('Added to ' + DAYS_LONG[day] + '.');
      break;
    }
    case 'add-to': {
      const day = +d.day;
      editWeek(mon, (wk) => { wk.days['d' + day] = dayItems(wk, day).concat([{ k: uid(), w: d.w, done: false }]); });
      toast('Added to ' + DAYS_LONG[day] + ', week ' + isoWeek(mon) + '.');
      if (state.view === 'week') render();
      break;
    }
    case 'remove':
      editWeek(mon, (wk) => { wk.days['d' + d.day] = dayItems(wk, +d.day).filter((it) => it.k !== d.k); });
      render();
      break;
    case 'swap': {
      const it = findItem(d.day, d.k);
      if (!it || !WMAP[it.w]) break;
      const nx = swapCandidate(state.profile, getWeek(mon), WMAP[it.w]);
      if (!nx) { toast('No similar workout at your level.'); break; }
      editWeek(mon, (wk) => { const t = dayItems(wk, +d.day).find((z) => z.k === d.k); if (t) t.w = nx.id; });
      render();
      toast('Swapped for ' + nx.name + '.');
      break;
    }
    case 'swap-to':
      editWeek(mon, (wk) => { const t = dayItems(wk, +d.day).find((z) => z.k === d.k); if (t) t.w = d.w; });
      state.sheet = { type: 'workout', w: d.w, day: +d.day, k: d.k };
      render();
      renderSheet();
      toast('Swapped.');
      break;
    case 'open':
      openSheet({ type: 'workout', w: d.w, day: d.day != null && d.k ? +d.day : null, k: d.k || null });
      break;
    case 'close':
      closeSheet();
      break;
    case 'toggle-done': {
      const it = findItem(d.day, d.k);
      if (!it) break;
      if (it.done) {
        editWeek(mon, (wk) => { const t = dayItems(wk, +d.day).find((z) => z.k === d.k); if (t) t.done = false; });
        render();
        toast('Marked as not done. The diary entry is kept.');
      } else openSheet({ type: 'log', isNew: true, entry: newEntryFrom(it, +d.day, 'done') });
      break;
    }
    case 'log-item':
    case 'log-skip': {
      const it = findItem(d.day, d.k);
      if (!it) break;
      openSheet({ type: 'log', isNew: true, entry: newEntryFrom(it, +d.day, d.act === 'log-skip' ? 'skipped' : 'done') });
      break;
    }
    case 'log-new': {
      const date = state.weekOffset === 0 ? new Date() : viewMonday();
      openSheet({ type: 'log', isNew: true, entry: { id: uid(), date: ymd(date), sport: 'run', title: '', min: 45, rpe: 4, feel: 0, note: '', status: 'done' } });
      break;
    }
    case 'log-edit': {
      const e = state.diary[d.id];
      if (e) openSheet({ type: 'log', isNew: false, entry: clone(e) });
      break;
    }
    case 'feel': {
      if (state.sheet?.type !== 'log') break;
      const e = state.sheet.entry;
      e.feel = e.feel === +d.v ? 0 : +d.v;
      document.querySelectorAll<HTMLElement>('#lg-feel button').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.v! === e.feel)));
      break;
    }
    case 'log-save': {
      if (state.sheet?.type !== 'log') break;
      const e = state.sheet.entry;
      e.date = val('lg-date') || e.date;
      e.sport = val('lg-sport') as Sport;
      e.title = val('lg-title').trim() || SPORT_LABEL[e.sport] + ' session';
      e.min = Math.max(0, +val('lg-min') || 0);
      e.rpe = +val('lg-rpe');
      e.note = val('lg-note').trim();
      e.status = ((document.querySelector<HTMLInputElement>('input[name="lg-status"]:checked')?.value) || 'done') as EntryStatus;
      e.ts = e.ts || Date.now();
      state.diary[e.id] = e;
      persistEntry(e.id);
      if (e.plan && e.status === 'done') {
        const plan = e.plan;
        const pm = parseYmd(plan.week.slice(1));
        const off = Math.round((mondayOf(pm).getTime() - mondayOf(new Date()).getTime()) / 6048e5);
        if (off === state.weekOffset)
          editWeek(mon, (wk) => { const t = dayItems(wk, plan.day).find((z) => z.k === plan.k); if (t) t.done = true; });
      }
      closeSheet();
      render();
      toast(e.status === 'skipped' ? 'Logged as skipped.' : 'Saved to your diary.');
      break;
    }
    case 'log-delete': {
      if (state.sheet?.type !== 'log') break;
      removeEntry(state.sheet.entry.id);
      closeSheet();
      render();
      toast('Entry deleted.');
      break;
    }
    case 'f-sport': state.lib.sport = d.v; state.lib.type = 'all'; render(); break;
    case 'f-type': state.lib.type = d.v; render(); break;
    case 'f-dur': state.lib.dur = d.v; render(); break;
  }
}

export function bindActions() {
  document.addEventListener('click', onClick);
  document.addEventListener('submit', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.sheet) closeSheet();
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target as HTMLInputElement;
    if (t.id === 'lib-q') { state.lib.q = t.value; $('#lib-list')!.innerHTML = libList(); return; }
    if (t.id === 'lg-rpe') { $('#lg-rpe-out')!.textContent = t.value; return; }
    if (state.view === 'profile' && $('#main')!.contains(t)) readProfile();
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target as HTMLInputElement;
    if (t.id === 'lib-fit') { state.lib.fit = t.checked; $('#lib-list')!.innerHTML = libList(); return; }
    if (t.id === 'lib-sort') { state.lib.sort = t.value as typeof state.lib.sort; $('#lib-list')!.innerHTML = libList(); return; }
    if (state.view === 'profile' && $('#main')!.contains(t)) readProfile();
  });
  window.addEventListener('hashchange', () => {
    const v = location.hash.slice(1) as View;
    if (VIEWS.includes(v) && v !== state.view) { state.view = v; render(); }
  });
}

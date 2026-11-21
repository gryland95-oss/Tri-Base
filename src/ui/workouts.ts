import { DAYS_LONG, INTENSITY, LEVELS, SPORT_LABEL, SPORTS } from '../constants';
import { WORKOUTS } from '../library';
import { fits } from '../planner';
import { state, viewMonday } from '../state';
import type { Workout } from '../types';
import { addDays, dots, esc, fmtDM } from '../util';

export function levelText(x: Workout) {
  return x.level.min === x.level.max ? LEVELS[x.level.min] : LEVELS[x.level.min] + '–' + LEVELS[x.level.max];
}

const DUR_BANDS: Record<string, [number, number]> = { '30': [0, 30], '45': [31, 45], '60': [46, 60], '90': [61, 90], '91': [91, 999] };

export function libFiltered(): Workout[] {
  const L = state.lib;
  const p = state.profile;
  const q = L.q.trim().toLowerCase();
  let list = WORKOUTS.filter((x) => (L.sport === 'all' || x.sport === L.sport) && (L.type === 'all' || x.type === L.type) && (!L.fit || fits(p, x)));
  const dr = DUR_BANDS[L.dur];
  if (dr) list = list.filter((x) => x.minutes >= dr[0] && x.minutes <= dr[1]);
  if (q) list = list.filter((x) => (x.name + ' ' + x.type + ' ' + x.purpose + ' ' + x.sport).toLowerCase().includes(q));
  const sorts: Record<string, (a: Workout, b: Workout) => number> = {
    short: (a, b) => a.minutes - b.minutes || a.intensity - b.intensity,
    long: (a, b) => b.minutes - a.minutes || a.intensity - b.intensity,
    easy: (a, b) => a.intensity - b.intensity || a.minutes - b.minutes,
    hard: (a, b) => b.intensity - a.intensity || a.minutes - b.minutes,
  };
  return list.sort(sorts[L.sort]);
}

function wcard(x: Workout) {
  return `<button class="wcard s-${x.sport}" data-act="${state.pick ? 'pick' : 'open'}" data-w="${x.id}">
    <span class="wtop"><span class="wname">${esc(x.name)}</span><span class="wmin num">${x.minutes}′</span></span>
    <span class="meta"><span>${SPORT_LABEL[x.sport]} · ${esc(x.type)}</span><span>${dots(x.intensity)} ${INTENSITY[x.intensity]}</span><span>${levelText(x)}</span></span>
    <span class="why">${esc(x.purpose)}</span>
  </button>`;
}

export function libList() {
  const list = libFiltered();
  const s = state.lib.sort;
  const opt = (v: string, l: string) => `<option value="${v}"${s === v ? ' selected' : ''}>${l}</option>`;
  return `<div class="listhead"><p class="muted"><span class="num">${list.length}</span> workout${list.length === 1 ? '' : 's'}${state.lib.fit ? ' that fit your level' : ''}</p>
    <label class="toggle">Sort <select id="lib-sort">${opt('short', 'Shortest first')}${opt('long', 'Longest first')}${opt('easy', 'Easiest first')}${opt('hard', 'Hardest first')}</select></label></div>
    ${list.length ? `<div class="wlist">${list.map(wcard).join('')}</div>` : '<div class="empty">No workouts match. Try a longer duration or turn off “Fit my level”.</div>'}`;
}

export function viewLibrary() {
  const L = state.lib;
  const types = [...new Set(WORKOUTS.filter((x) => L.sport === 'all' || x.sport === L.sport).map((x) => x.type))];
  let h = '';
  if (state.pick) {
    const d = addDays(viewMonday(), state.pick.day);
    h += `<div class="pickbar"><p>Choose a workout for ${DAYS_LONG[state.pick.day]} ${fmtDM(d)}</p><button data-act="pick-cancel">Cancel</button></div>`;
  }
  const durs: [string, string][] = [['all', 'Any'], ['30', '≤ 30 min'], ['45', '30–45'], ['60', '45–60'], ['90', '60–90'], ['91', '90 min +']];
  h += `<section class="filters card">
    <input class="search" id="lib-q" type="search" placeholder="Search, e.g. threshold, hills, drills" value="${esc(L.q)}" aria-label="Search workouts">
    <div class="chips"><span class="lbl">Sport</span>
      <button class="chip" data-act="f-sport" data-v="all" aria-pressed="${L.sport === 'all'}">All</button>
      ${SPORTS.map((s) => `<button class="chip sport s-${s}" data-act="f-sport" data-v="${s}" aria-pressed="${L.sport === s}">${SPORT_LABEL[s]}</button>`).join('')}
    </div>
    <div class="chips"><span class="lbl">Type</span>
      <button class="chip" data-act="f-type" data-v="all" aria-pressed="${L.type === 'all'}">All</button>
      ${types.map((t) => `<button class="chip" data-act="f-type" data-v="${esc(t)}" aria-pressed="${L.type === t}">${esc(t)}</button>`).join('')}
    </div>
    <div class="chips"><span class="lbl">Duration</span>
      ${durs.map(([v, l]) => `<button class="chip" data-act="f-dur" data-v="${v}" aria-pressed="${L.dur === v}">${l}</button>`).join('')}
    </div>
    <label class="toggle"><input type="checkbox" id="lib-fit" ${L.fit ? 'checked' : ''}> Fit my level (${(['swim', 'bike', 'run'] as const).map((s) => SPORT_LABEL[s] + ': ' + LEVELS[state.profile.lv[s]]).join(', ')})</label>
  </section>
  <section id="lib-list">${libList()}</section>`;
  return h;
}

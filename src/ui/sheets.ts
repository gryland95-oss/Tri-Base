import { DAYS, FEEL, INTENSITY, SPORT_LABEL, SPORTS, ZONE_INFO } from '../constants';
import { WMAP } from '../library';
import { alternatives, pairs } from '../planner';
import { state, viewMonday, weekId } from '../state';
import type { DiaryEntry, EntryStatus, PlanItem, Workout } from '../types';
import { $, addDays, dots, esc, fmtMin, isoWeek, uid, ymd } from '../util';
import { zoneTarget } from '../zones';
import { levelText } from './workouts';
import type { Sheet } from '../state';

let lastFocus: HTMLElement | null = null;

export function openSheet(s: Sheet) {
  if (!state.sheet) lastFocus = document.activeElement as HTMLElement | null;
  state.sheet = s;
  renderSheet();
  $('#sheet')!.hidden = false;
  document.body.classList.add('sheet-open');
  const panel = $('#sheet-panel')!;
  panel.scrollTop = 0;
  const f = panel.querySelector<HTMLElement>('[data-autofocus]') || panel.querySelector<HTMLElement>('button');
  f?.focus({ preventScroll: true });
}

export function closeSheet() {
  state.sheet = null;
  $('#sheet')!.hidden = true;
  $('#sheet-panel')!.innerHTML = '';
  document.body.classList.remove('sheet-open');
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  lastFocus = null;
}

export function renderSheet() {
  const s = state.sheet;
  if (!s) return;
  const P = $('#sheet-panel')!;
  P.innerHTML = s.type === 'workout' ? sheetWorkout(s) : sheetLog(s);
}

const miniBtn = (y: Workout) =>
  `<button class="mini s-${y.sport}" data-act="open" data-w="${y.id}"><span class="mn">${esc(y.name)}</span><span class="mm">${SPORT_LABEL[y.sport]} · ${y.minutes}′ · ${INTENSITY[y.intensity]}</span></button>`;

function sheetWorkout(s: Extract<Sheet, { type: 'workout' }>) {
  const x = WMAP[s.w];
  const p = state.profile;
  const mon = viewMonday();
  const hasZones = x.steps.some((st) => st.zone > 0);
  const alts = alternatives(p, x, state.lib.fit);
  const inWeek = s.day != null && !!s.k;
  const thrName = x.sport === 'run' ? 'run threshold' : x.sport === 'bike' ? 'FTP' : 'CSS';
  let h = `<div class="sheet-head s-${x.sport}"><div class="sh-txt"><div class="kicker">${SPORT_LABEL[x.sport]} · ${esc(x.type)}</div><h2>${esc(x.name)}</h2>
    <p class="meta" style="margin-top:4px"><span class="num">${fmtMin(x.minutes)}</span><span>${dots(x.intensity)} ${INTENSITY[x.intensity]}</span><span>${levelText(x)}</span></p></div>
    <button class="icon-btn" data-act="close" aria-label="Close" data-autofocus>×</button></div>
  <div class="sheet-body s-${x.sport}">
    <p>${esc(x.purpose)}</p>
    <div><div class="section-t">The session</div><ol class="steps">${x.steps.map((st) => {
      const tgt = st.zone ? zoneTarget(p.thr, x.sport, st.zone) : null;
      return `<li>${st.zone ? `<span class="zchip z${st.zone}" title="${ZONE_INFO[st.zone].name}">Z${st.zone}</span>` : '<span class="zchip z0">·</span>'}<span>${esc(st.text)}${st.zone ? `<span class="ztarget">${tgt ? tgt + ' · ' : ''}${ZONE_INFO[st.zone].name}, ${ZONE_INFO[st.zone].rpe}</span>` : ''}</span></li>`;
    }).join('')}</ol>
      ${x.tip ? `<p class="muted" style="margin-top:8px;font-size:.9rem"><strong>Tip:</strong> ${esc(x.tip)}</p>` : ''}
      ${hasZones && !zoneTarget(p.thr, x.sport, 2) && ['swim', 'bike', 'run'].includes(x.sport) ? `<p class="muted" style="margin-top:6px;font-size:.85rem">Add your ${thrName} in Profile to see your own targets.</p>` : ''}
    </div>`;
  if (inWeek) {
    h += `<div class="row"><button class="btn primary" data-act="log-item" data-day="${s.day}" data-k="${s.k}">Log as done</button><button class="btn" data-act="log-skip" data-day="${s.day}" data-k="${s.k}">Skipped it</button></div>`;
  } else {
    h += `<div><div class="section-t">Add to week ${isoWeek(mon)}</div><div class="dayadd">${DAYS.map((d, i) => `<button data-act="add-to" data-w="${x.id}" data-day="${i}">${d}</button>`).join('')}</div></div>`;
  }
  h += `<div><div class="section-t">Fits well with</div><div class="pairs">${pairs(p, x).map(([t, list, note]) => `<div class="pairgroup"><strong>${t}</strong><p class="note">${esc(note)}</p><div class="minis">${list.map(miniBtn).join('')}</div></div>`).join('')}</div></div>`;
  if (alts.length) {
    h += `<div><div class="section-t">Other ${esc(x.type.toLowerCase())} workouts${inWeek ? ' (tap Swap to replace)' : ''}</div><div class="minis">${alts.map((y) => inWeek ? `<div class="row" style="flex-wrap:nowrap">${miniBtn(y)}<button class="btn small" data-act="swap-to" data-w="${y.id}" data-day="${s.day}" data-k="${s.k}">Swap</button></div>` : miniBtn(y)).join('')}</div></div>`;
  }
  return h + '</div>';
}

function sheetLog(s: Extract<Sheet, { type: 'log' }>) {
  const e = s.entry;
  return `<div class="sheet-head s-${e.sport}"><div class="sh-txt"><div class="kicker">${s.isNew ? 'Log a session' : 'Edit entry'}</div><h2>${esc(e.title || 'Session')}</h2></div><button class="icon-btn" data-act="close" aria-label="Close">×</button></div>
  <form class="sheet-body" id="logf">
    <div class="grid2">
      <div class="field"><label for="lg-date">Date</label><input type="date" id="lg-date" value="${esc(e.date)}"></div>
      <div class="field"><label for="lg-sport">Sport</label><select id="lg-sport">${SPORTS.map((sp) => `<option value="${sp}"${e.sport === sp ? ' selected' : ''}>${SPORT_LABEL[sp]}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label for="lg-title">Session</label><input type="text" id="lg-title" value="${esc(e.title)}" placeholder="e.g. Easy run with friends" data-autofocus></div>
    <div class="field"><span class="flabel">Status</span><div class="seg" role="radiogroup"><label><input type="radio" name="lg-status" value="done" ${e.status !== 'skipped' ? 'checked' : ''}><span>Completed</span></label><label><input type="radio" name="lg-status" value="skipped" ${e.status === 'skipped' ? 'checked' : ''}><span>Skipped</span></label></div></div>
    <div class="grid2">
      <div class="field"><label for="lg-min">Duration (min)</label><input type="number" id="lg-min" inputmode="numeric" min="0" max="900" value="${esc(e.min)}"></div>
      <div class="field"><label for="lg-rpe">Effort (RPE): <span class="rpe-out num" id="lg-rpe-out">${e.rpe || 5}</span>/10</label><input type="range" id="lg-rpe" min="1" max="10" value="${e.rpe || 5}"></div>
    </div>
    <div class="field"><span class="flabel">How did you feel?</span><div class="feel" id="lg-feel">${FEEL.slice(1).map((l, i) => `<button type="button" data-act="feel" data-v="${i + 1}" aria-pressed="${e.feel === i + 1}">${l}</button>`).join('')}</div></div>
    <div class="field"><label for="lg-note">Notes</label><textarea id="lg-note" placeholder="How it went, conditions, anything to remember">${esc(e.note)}</textarea></div>
    <div class="row"><button type="button" class="btn primary" data-act="log-save">Save entry</button><button type="button" class="btn ghost" data-act="close">Cancel</button>${s.isNew ? '' : '<button type="button" class="btn ghost danger" data-act="log-delete" style="margin-left:auto">Delete</button>'}</div>
  </form>`;
}

export function newEntryFrom(item: PlanItem, dayIdx: number, status: EntryStatus): DiaryEntry {
  const x = WMAP[item.w];
  const d = addDays(viewMonday(), dayIdx);
  return {
    id: uid(), date: ymd(d), sport: x.sport, title: x.name, wid: x.id,
    plan: { week: weekId(viewMonday()), day: dayIdx, k: item.k },
    min: status === 'skipped' ? 0 : x.minutes,
    rpe: x.intensity === 1 ? 3 : x.intensity === 2 ? 5 : 8,
    feel: 0, note: '', status,
  };
}

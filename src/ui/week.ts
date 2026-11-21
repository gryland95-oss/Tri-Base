import { DAYS, INTENSITY, SPORT_LABEL, SPORTS } from '../constants';
import { WMAP } from '../library';
import { analyse, dayItems } from '../planner';
import { getWeek, state, viewMonday } from '../state';
import type { PlanItem } from '../types';
import { addDays, dots, esc, fmtDM, fmtMin, isoWeek, ymd } from '../util';

function itemRow(it: PlanItem, dayIdx: number) {
  const x = WMAP[it.w];
  if (!x) return '';
  return `<div class="item s-${x.sport} ${it.done ? 'done' : ''}">
    <button class="check" data-act="toggle-done" data-day="${dayIdx}" data-k="${it.k}" aria-label="${it.done ? 'Mark as not done' : 'Log as done'}: ${esc(x.name)}" title="${it.done ? 'Mark as not done' : 'Log as done'}">✓</button>
    <button class="item-main" data-act="open" data-w="${x.id}" data-day="${dayIdx}" data-k="${it.k}">
      <span class="item-name">${esc(x.name)}</span>
      <span class="meta"><span>${SPORT_LABEL[x.sport]} · ${esc(x.type)}</span><span class="num">${fmtMin(x.minutes)}</span><span>${dots(x.intensity)} ${INTENSITY[x.intensity]}</span></span>
    </button>
    <div class="item-tools"><button data-act="swap" data-day="${dayIdx}" data-k="${it.k}" title="Swap for a similar workout">Swap</button><button data-act="remove" data-day="${dayIdx}" data-k="${it.k}" title="Remove from this day">Remove</button></div>
  </div>`;
}

export function weekHead(title: string, sub: string) {
  return `<section class="weekhead">
    <button class="icon-btn" data-act="wk-prev" aria-label="Previous week">‹</button>
    <div class="wh-title"><h2>${title}</h2><p class="num">${sub}</p></div>
    ${state.weekOffset !== 0 ? '<button class="btn small" data-act="wk-today">This week</button>' : ''}
    <button class="icon-btn" data-act="wk-next" aria-label="Next week">›</button>
  </section>`;
}

export function viewWeek() {
  const mon = viewMonday();
  const wk = getWeek(mon);
  const p = state.profile;
  const a = analyse(p, wk);
  const todayStr = ymd(new Date());
  const isGen = !!wk.gen;
  let h = weekHead(`Week ${isoWeek(mon)}`, `${fmtDM(mon)} – ${fmtDM(addDays(mon, 6))}${state.weekOffset === 0 ? ' · this week' : ''}`);
  if (p.example) {
    h += `<div class="callout"><p><strong>This plan uses an example profile.</strong> Set your level in each sport and the hours you have, and the week rebuilds around you.</p><button class="btn primary" data-act="nav" data-v="profile">Set up profile</button></div>`;
  } else if (isGen) {
    h += `<div class="callout"><p>Suggested week from your profile (${p.hours} h, ${esc(p.goal)}). Change anything and it saves as your plan.</p></div>`;
  }
  const maxMin = Math.max(a.total, 1);
  const shown = SPORTS.filter((s) => a.bySport[s]);
  h += `<section class="card">
    <div class="tiles">
      <div class="tile"><div class="label">Planned</div><div class="val num">${fmtMin(a.total)}</div><div class="sub">of ${p.hours} h available</div></div>
      <div class="tile"><div class="label">Done</div><div class="val num">${a.done} / ${a.sessions}</div><div class="sub">sessions</div></div>
      <div class="tile"><div class="label">Hard sessions</div><div class="val num">${a.hard}</div><div class="sub">threshold or harder</div></div>
    </div>
    <div class="mixbar" role="img" aria-label="Time per sport">${shown.map((s) => `<span class="s-${s}" style="width:${(a.bySport[s] / maxMin) * 100}%"></span>`).join('')}</div>
    <div class="legend">${shown.map((s) => `<span class="s-${s}"><b></b>${SPORT_LABEL[s]} <span class="num">${fmtMin(a.bySport[s])}</span></span>`).join('')}</div>
    <div class="warnings">${a.warnings.length ? a.warnings.map((x) => `<div class="warn">${esc(x)}</div>`).join('') : a.sessions ? '<div class="okmsg">Balanced week: hard days are spread out and every sport is covered.</div>' : ''}</div>
    <div class="row" style="margin-top:12px"><button class="btn small" data-act="regen">${isGen ? 'Suggest a different week' : 'Replace with a suggested week'}</button></div>
  </section>`;
  h += '<section class="days">';
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i);
    const items = dayItems(wk, i);
    const tot = items.reduce((s, it) => s + (WMAP[it.w]?.minutes || 0), 0);
    const isToday = ymd(d) === todayStr;
    h += `<div class="day ${isToday ? 'today' : ''}">
      <div class="day-h"><h3>${DAYS[i]}</h3><span class="date num">${fmtDM(d)}</span>${isToday ? '<span class="badge">Today</span>' : ''}<span class="tot num">${tot ? fmtMin(tot) : ''}</span></div>
      ${items.length ? items.map((it) => itemRow(it, i)).join('') : '<p class="rest">Rest day</p>'}
      <button class="add-btn" data-act="add" data-day="${i}">+ Add workout</button>
    </div>`;
  }
  h += '</section>';
  return h;
}

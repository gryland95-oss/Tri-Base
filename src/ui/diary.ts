import { DAYS, FEEL, SPORT_LABEL, SPORTS } from '../constants';
import { state, viewMonday } from '../state';
import type { DiaryEntry, Sport } from '../types';
import { addDays, esc, fmtDM, fmtMin, isoWeek, parseYmd, ymd } from '../util';
import { weekHead } from './week';

function entriesForWeek(mon: Date) {
  const a = ymd(mon), b = ymd(addDays(mon, 6));
  return Object.values(state.diary).filter((e) => e.date >= a && e.date <= b);
}

function entryRow(e: DiaryEntry) {
  const skipped = e.status === 'skipped';
  return `
      <div class="entry s-${esc(e.sport)}"><div class="eb">
        <span class="en">${esc(e.title)} ${skipped ? '<span class="pill skip">Skipped</span>' : ''}</span>
        <span class="meta"><span>${SPORT_LABEL[e.sport] || ''}</span>${!skipped ? `<span class="num">${fmtMin(e.min)}</span>${e.rpe ? `<span class="num">RPE ${e.rpe}</span>` : ''}${e.feel ? `<span>Felt ${FEEL[e.feel]}</span>` : ''}` : ''}</span>
        ${e.note ? `<p class="note">${esc(e.note)}</p>` : ''}
      </div><div class="row" style="align-self:flex-start"><button class="btn small ghost" data-act="log-edit" data-id="${esc(e.id)}">Edit</button></div></div>`;
}

export function viewDiary() {
  const mon = viewMonday();
  const es = entriesForWeek(mon);
  const doneE = es.filter((e) => e.status !== 'skipped');
  const mins = doneE.reduce((s, e) => s + (+e.min || 0), 0);
  const rpes = doneE.filter((e) => e.rpe).map((e) => +e.rpe);
  const avg = rpes.length ? (rpes.reduce((a, b) => a + b, 0) / rpes.length).toFixed(1) : '–';

  // 6-week chart
  const cols: { m: Date; by: Record<Sport, number>; tot: number; cur: boolean }[] = [];
  let maxV = 60;
  for (let k = 5; k >= 0; k--) {
    const m = addDays(mon, -7 * k);
    const by = Object.fromEntries(SPORTS.map((s) => [s, 0])) as Record<Sport, number>;
    entriesForWeek(m).filter((e) => e.status !== 'skipped').forEach((e) => (by[e.sport] = (by[e.sport] || 0) + (+e.min || 0)));
    const tot = SPORTS.reduce((s, x) => s + by[x], 0);
    maxV = Math.max(maxV, tot);
    cols.push({ m, by, tot, cur: k === 0 });
  }
  const skippedN = es.length - doneE.length;
  let h = weekHead('Diary', `Week ${isoWeek(mon)} · ${fmtDM(mon)} – ${fmtDM(addDays(mon, 6))}`);
  h += `<section class="card">
    <div class="tiles">
      <div class="tile"><div class="label">Trained</div><div class="val num">${fmtMin(mins)}</div><div class="sub">this week</div></div>
      <div class="tile"><div class="label">Sessions</div><div class="val num">${doneE.length}</div><div class="sub">${skippedN ? skippedN + ' skipped' : 'logged'}</div></div>
      <div class="tile"><div class="label">Average effort</div><div class="val num">${avg}</div><div class="sub">RPE, 1–10</div></div>
    </div>
    <div style="margin-top:16px" class="section-t">Last 6 weeks</div>
    <div class="chart" role="img" aria-label="Training time per week for the last six weeks">
      ${cols.map((c) => `<div class="col ${c.cur ? 'cur' : ''}"><span class="v num">${c.tot ? fmtMin(c.tot) : '0'}</span><div class="stack" style="height:${(c.tot / maxV) * 100}%">${SPORTS.filter((s) => c.by[s]).map((s) => `<span class="s-${s}" style="height:${(c.by[s] / c.tot) * 100}%"></span>`).join('')}</div></div>`).join('')}
    </div>
    <div class="chart-x">${cols.map((c) => `<span class="num">W${isoWeek(c.m)}</span>`).join('')}</div>
  </section>
  <div class="row"><button class="btn primary" data-act="log-new">Log a session</button></div>`;

  const all = Object.values(state.diary).sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  if (!all.length) return h + '<div class="empty">No sessions logged yet. Tick a workout in your week, or log one here.</div>';
  const groups: Record<string, DiaryEntry[]> = {};
  all.forEach((e) => (groups[e.date] = groups[e.date] || []).push(e));
  h += '<section class="entries">';
  Object.keys(groups).sort().reverse().forEach((d) => {
    const dt = parseYmd(d);
    h += `<div><div class="edate">${DAYS[(dt.getDay() + 6) % 7]} ${fmtDM(dt)}</div><div class="entries" style="gap:8px">${groups[d].map(entryRow).join('')}</div></div>`;
  });
  return h + '</section>';
}

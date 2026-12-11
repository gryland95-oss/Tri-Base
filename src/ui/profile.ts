import { DAYS_LONG, ENDURANCE, GOALS, LEVEL_HINT, SPORT_LABEL, ZONE_INFO } from '../constants';
import { persistProfileSoon, state } from '../state';
import type { Goal, Level } from '../types';
import { $, esc } from '../util';
import { zoneTarget } from '../zones';

export function zonesTable() {
  const thr = state.profile.thr;
  const rows = [1, 2, 3, 4, 5].map((z) => `<tr><td><span class="zchip z${z}">Z${z}</span></td><td>${ZONE_INFO[z].name}<br><span class="muted">${ZONE_INFO[z].rpe}</span></td>
    <td class="num">${zoneTarget(thr, 'swim', z) || '–'}</td><td class="num">${zoneTarget(thr, 'bike', z) || '–'}</td><td class="num">${zoneTarget(thr, 'run', z) || '–'}</td></tr>`).join('');
  return `<div class="ztable-wrap"><table class="zones"><thead><tr><th>Zone</th><th>Feels like</th><th>Swim</th><th>Bike</th><th>Run</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

const seg = (name: string, opts: [number, string][], val: number, sc: string) =>
  `<div class="seg ${sc}" role="radiogroup">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${val === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;

export function viewProfile() {
  const p = state.profile;
  return `<section><h2>Your profile</h2><p class="muted">Your levels decide which workouts you see and how your week is built. Changes save automatically.</p></section>
  <form id="pf" class="card" style="display:flex;flex-direction:column;gap:14px">
    <div class="grid2">
      <div class="field"><label for="pf-name">Name</label><input type="text" id="pf-name" name="name" value="${esc(p.name)}" placeholder="Optional" autocomplete="given-name"></div>
      <div class="field"><label for="pf-goal">Goal race</label><select id="pf-goal" name="goal">${GOALS.map((g) => `<option${p.goal === g ? ' selected' : ''}>${g}</option>`).join('')}</select></div>
    </div>
    <div class="grid2">
      <div class="field"><label for="pf-hours">Training time per week: <span class="num" id="pf-hours-out">${p.hours} h</span></label><input type="range" id="pf-hours" name="hours" min="3" max="10" step="1" value="${p.hours}"></div>
      <div class="field"><label for="pf-rest">Preferred rest day</label><select id="pf-rest" name="rest">${DAYS_LONG.map((d, i) => `<option value="${i}"${+p.rest === i ? ' selected' : ''}>${d}</option>`).join('')}</select></div>
    </div>
  </form>
  <section class="card">
    <h3>Level per sport</h3>
    ${ENDURANCE.map((s) => `<div class="lvl-row s-${s}"><div class="lh"><strong>${SPORT_LABEL[s]}</strong><span class="hint" id="hint-${s}">${LEVEL_HINT[s][p.lv[s]]}</span></div>
      ${seg('lv-' + s, [[1, 'New'], [2, 'Developing'], [3, 'Experienced']], p.lv[s], 's-' + s)}</div>`).join('')}
  </section>
  <section class="card" style="display:flex;flex-direction:column;gap:12px">
    <div><h3>Training zones</h3><p class="muted">Optional. Add a test result to see your own paces and watts in every workout. Without them, use the feel and RPE column.</p></div>
    <div class="grid3">
      <div class="field"><label for="pf-css">Swim CSS (min:s /100 m)</label><input type="text" id="pf-css" name="css" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="e.g. 2:05" value="${esc(p.thr.css)}"></div>
      <div class="field"><label for="pf-ftp">Bike FTP (W)</label><input type="number" id="pf-ftp" name="ftp" inputmode="numeric" min="50" max="500" placeholder="e.g. 200" value="${esc(p.thr.ftp)}"></div>
      <div class="field"><label for="pf-run">Run threshold (min:s /km)</label><input type="text" id="pf-run" name="run" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="e.g. 5:15" value="${esc(p.thr.run)}"></div>
    </div>
    <div id="zones">${zonesTable()}</div>
    <p class="muted" style="font-size:.85rem">How to test: run threshold is roughly your average pace for a hard 30 min solo run. FTP is about 95% of your average power for a 20 min all-out ride. CSS comes from a 400 m and 200 m time trial: (400 m time − 200 m time) ÷ 2.</p>
  </section>`;
}

/** Reads the profile form after any change, saves shortly after. */
export function readProfile() {
  const p = state.profile;
  const v = (id: string) => ($<HTMLInputElement>('#' + id)?.value ?? '');
  p.name = v('pf-name');
  p.goal = (v('pf-goal') as Goal) || p.goal;
  p.hours = +v('pf-hours') || p.hours;
  p.rest = +v('pf-rest');
  ENDURANCE.forEach((s) => {
    const c = document.querySelector<HTMLInputElement>(`input[name="lv-${s}"]:checked`);
    if (c) p.lv[s] = +c.value as Level;
    const h = $('#hint-' + s);
    if (h) h.textContent = LEVEL_HINT[s][p.lv[s]];
  });
  p.thr = { css: v('pf-css').trim(), ftp: v('pf-ftp').trim(), run: v('pf-run').trim() };
  p.example = false;
  state.gen = {};
  const out = $('#pf-hours-out');
  if (out) out.textContent = p.hours + ' h';
  const z = $('#zones');
  if (z) z.innerHTML = zonesTable();
  persistProfileSoon();
}

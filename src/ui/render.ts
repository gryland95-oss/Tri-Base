import { state } from '../state';
import type { View } from '../state';
import { $ } from '../util';
import { viewDiary } from './diary';
import { viewProfile } from './profile';
import { renderSheet } from './sheets';
import { viewWeek } from './week';
import { viewLibrary } from './workouts';

const VIEW_FN: Record<View, () => string> = {
  week: viewWeek,
  workouts: viewLibrary,
  diary: viewDiary,
  profile: viewProfile,
};

export function render() {
  document.querySelectorAll<HTMLElement>('#tabs button').forEach((b) =>
    b.setAttribute('aria-current', b.dataset.v === state.view ? 'page' : 'false'),
  );
  $('#main')!.innerHTML = VIEW_FN[state.view]();
  if (state.sheet) renderSheet();
}

export function go(view: View) {
  state.view = view;
  if (view !== 'workouts') state.pick = null;
  try {
    history.replaceState(null, '', '#' + view);
  } catch {
    location.hash = view;
  }
  render();
  window.scrollTo(0, 0);
}

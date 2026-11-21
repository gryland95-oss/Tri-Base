import './styles.css';
import { Capacitor } from '@capacitor/core';
import { bindActions } from './actions';
import { VIEWS, flushProfile, state, toast, useStore } from './state';
import type { View } from './state';
import { deviceKV } from './storage/kv';
import { createStore } from './storage/store';
import { render } from './ui/render';

async function start() {
  const store = createStore(deviceKV);
  useStore(store);
  try {
    const data = await store.load();
    state.profile = data.profile;
    state.weeks = data.weeks;
    state.diary = data.diary;
  } catch (err) {
    console.error(err);
    toast(err instanceof Error ? err.message : 'Could not read saved data.');
  }

  const v = location.hash.slice(1) as View;
  if (VIEWS.includes(v)) state.view = v;
  bindActions();
  render();

  // Save a half-typed profile edit when the app is closed or sent to the background.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushProfile();
  });
  window.addEventListener('pagehide', flushProfile);

  if (!Capacitor.isNativePlatform()) {
    // Ask the browser not to clear our data under storage pressure.
    navigator.storage?.persist?.().catch(() => {});
    // Offline support for the web version (home-screen install).
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      const { registerSW } = await import('virtual:pwa-register');
      registerSW({ immediate: true });
    }
  }
}

start();

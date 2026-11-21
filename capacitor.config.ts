import type { CapacitorConfig } from '@capacitor/cli';

// appId is permanent once the app is in the stores. Placeholder until the
// app name check in Phase 1 and the developer accounts in Phase 5.
const config: CapacitorConfig = {
  appId: 'app.tribase.planner',
  appName: 'Tri Base',
  webDir: 'dist',
  ios: { contentInset: 'never' },
};

export default config;

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'edu.uokirkuk.pe.crossflowlab',
  appName: 'CrossFlow Lab',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F6F5F1',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;

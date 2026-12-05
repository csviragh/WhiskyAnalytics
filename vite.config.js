import { defineConfig } from 'vite';

// Project site path: https://csviragh.github.io/WhiskyAnalytics/
// Dev (`npm start`) and the production build both use this base.
export default defineConfig({
  base: '/WhiskyAnalytics/',
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});

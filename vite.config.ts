import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâ€"file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {
        // CRITICAL: the backend writes server/db.json + server/uploads on every
        // message send / product change. Without ignoring these, Vite triggers a
        // full page reload on every send (looks like the site refreshing itself
        // and switching accounts after reload). Ignore all backend data files.
        ignored: [
          '**/server/db.json',
          '**/server/uploads/**',
          '**/dev-live.log',
          '**/dev-run.log',
        ],
      },
      // Proxy API + uploaded images to the Express backend so the frontend
      // stays same-origin (fixes "Failed to fetch" on localhost / LAN).
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
  };
});

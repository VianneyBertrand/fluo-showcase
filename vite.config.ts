import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The interface (web/). npm run dev:web needs the local server too (npm start): it gives the API and the files that Vite
// does not build (scripts/site-files.mjs).
const LOCAL_SERVER = 'http://localhost:4321';

export default defineConfig({
  root: 'web',
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  server: {
    fs: { allow: ['..'] }, // lib/ is shared with the server
    // The API only takes changes that come from its own address (lib/handlers.js): in development, the page says it does.
    proxy: {
      '/api': { target: LOCAL_SERVER, headers: { origin: LOCAL_SERVER } },
      '/data': LOCAL_SERVER,
      '/fonts': LOCAL_SERVER,
      '/privacy.html': LOCAL_SERVER,
      '/apple-touch-icon.png': LOCAL_SERVER,
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0, // the security headers refuse a font or a script written inside a page (scripts/site-headers.mjs)
  },
  test: { environment: 'jsdom', css: { include: /theme\.css/ }, include: ['src/**/*.test.{ts,tsx}'] },
});

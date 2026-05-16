import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Resolve once at config-load. Surfaced via __APP_VERSION__ /
// __BUILD_COMMIT__ in the bundle (see src/lib/version.ts) so the
// Settings About card and the Debug log copy both pin the exact build.
const pkg = JSON.parse(
  readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8'),
) as { version: string };

function gitShortSha(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'dev';
  }
}

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_COMMIT__: JSON.stringify(gitShortSha()),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Prompt-based updates: the SW installs in the background, then we
      // surface a toast and let the user trigger the reload. See
      // src/lib/swUpdate.ts for the registration + onNeedRefresh wiring.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'PMOSync — PCOS Pattern Finder',
        short_name: 'PMOSync',
        description:
          'Find hidden links between your lifestyle and PCOS symptoms. Private, offline, open-source.',
        theme_color: '#3a0ca3',
        background_color: '#0b0220',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        // No clientsClaim/skipWaiting: we want the new SW to stay in the
        // 'waiting' state until the user accepts the refresh toast, so
        // the page they're currently viewing never gets served half-new
        // assets and never races a Dexie schema migration.
      },
      devOptions: { enabled: true, type: 'module' },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});

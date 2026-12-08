import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the app from /math-lab/ (ARCHITECTURE §10).
const base = process.env.BASE_PATH ?? '/math-lab/';

/**
 * The page security policy (FAMILY-SYNC §10), only in the built app: the dev
 * server injects inline scripts. connect-src stays open to any https host,
 * because the parent chooses where the family config lives; the signature
 * is what protects it.
 */
const CSP = [
  "script-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "connect-src 'self' https:",
  "form-action 'none'",
].join('; ');

export default defineConfig({
  base,
  plugins: [
    {
      name: 'math-lab-csp',
      apply: 'build',
      transformIndexHtml: () => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
          injectTo: 'head-prepend',
        },
      ],
    },
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/*.svg', 'icons/*.png'],
      manifest: {
        name: 'Math Lab',
        short_name: 'Math Lab',
        description: 'Matemáticas con sentido: juegos visuales para aprender a pensar los números.',
        lang: 'es-ES',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        background_color: '#FFF8EE',
        theme_color: '#1F5FAD',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        navigateFallback: `${base}index.html`,
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
  },
});

/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  // Base relativa: la app funciona en cualquier subruta (GitHub Pages, intranet…).
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Calculadora Eléctrica BT/MT',
        short_name: 'CalcEléctrica',
        description: 'Cálculos eléctricos de BT y MT/AT según REBT, ITC-LAT, ITC-RAT y UNE-EN 60909',
        lang: 'es',
        theme_color: '#1e3a8a',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '.',
        categories: ['productivity', 'utilities'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
        shortcuts: [
          { name: 'Proyectos', url: './#/proyectos' },
          { name: 'Sección de conductores', url: './#/bt/seccion' },
          { name: 'Cortocircuito MT', url: './#/mt/cortocircuito' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // pdfmake, sus fuentes y ExcelJS superan los 2 MiB por defecto: se precachean para exportar sin conexión.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/core/**/*.ts'], exclude: ['**/*.test.ts'] },
  },
});

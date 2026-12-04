/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

/** Favicon en línea y sin metadatos de PWA (versión de un solo archivo HTML). */
const htmlAutonomo = () => ({
  name: 'html-autonomo',
  transformIndexHtml(html: string) {
    const svg = Buffer.from(readFileSync(new URL('./public/icon.svg', import.meta.url))).toString('base64');
    return html.replace('href="./icon.svg"', `href="data:image/svg+xml;base64,${svg}"`).replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '');
  },
});

export default defineConfig(({ mode }) => {
  // `vite build --mode html`: toda la aplicación en un único index.html que se abre con doble clic (sin servidor ni PWA).
  const html = mode === 'html';
  return {
  // Base relativa: la app funciona en cualquier subruta (GitHub Pages, intranet…).
  base: './',
  ...(html ? { publicDir: false as const, build: { outDir: 'dist-html', assetsInlineLimit: () => true, chunkSizeWarningLimit: 10_000 } } : {}),
  plugins: [
    react(),
    tailwindcss(),
    html ? [viteSingleFile(), htmlAutonomo()] : VitePWA({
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
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      ...(html ? { 'virtual:pwa-register/react': fileURLToPath(new URL('./src/components/sin-pwa.ts', import.meta.url)) } : {}),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/core/**/*.ts'], exclude: ['**/*.test.ts'] },
  },
};
});

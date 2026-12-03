/**
 * Genera los iconos PNG de la PWA a partir de public/icon.svg.
 * Uso: node scripts/generar-iconos.cjs  (requiere Playwright con Chromium)
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const pub = path.join(__dirname, '..', 'public');
const svg = fs.readFileSync(path.join(pub, 'icon.svg'), 'utf8');
// Versión "maskable": fondo a sangre y dibujo dentro de la zona segura (80 %).
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1e3a8a"/>
<g transform="translate(76.8 76.8) scale(0.7)"><path d="M290 64 140 288h96l-24 160 160-232h-98z" fill="#facc15"/></g></svg>`;
const apple = maskable; // iOS recorta las esquinas por su cuenta

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [nombre, contenido, tam] of [
    ['icon-192.png', svg, 192], ['icon-512.png', svg, 512], ['icon-maskable-512.png', maskable, 512], ['apple-touch-icon.png', apple, 180],
  ]) {
    await p.setViewportSize({ width: tam, height: tam });
    await p.setContent(`<html><body style="margin:0;background:transparent">${contenido.replace('<svg ', `<svg width="${tam}" height="${tam}" `)}</body></html>`);
    await p.screenshot({ path: path.join(pub, nombre), omitBackground: true, clip: { x: 0, y: 0, width: tam, height: tam } });
    console.log(nombre);
  }
  await b.close();
})();

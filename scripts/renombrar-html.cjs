// Renombra dist-html/index.html a «Calculadora-MT-BT.html» tras `vite build --mode html`.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, '..', 'dist-html');
const destino = path.join(dir, 'Calculadora-MT-BT.html');
fs.renameSync(path.join(dir, 'index.html'), destino);
const mb = (fs.statSync(destino).size / 1024 / 1024).toFixed(1);
console.log(`Versión HTML: ${path.relative(process.cwd(), destino)} (${mb} MB)`);

/**
 * Lista todas las tablas normativas con estado 'VERIFICAR' y los comentarios
 * `// VERIFICAR` del código. Uso: npm run normativa:pendientes
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { MetaNormativa } from '../src/data/normativa/esquema';

const raiz = join(import.meta.dirname, '..');

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? archivos(p) : p.endsWith('.ts') && !p.endsWith('.test.ts') ? [p] : [];
  });
}

const esMeta = (x: unknown): x is MetaNormativa =>
  typeof x === 'object' && x !== null && 'estado' in x && 'fuente' in x && 'id' in x;

let pendientes = 0;
console.log('\n=== Tablas normativas con estado VERIFICAR ===\n');
for (const f of archivos(join(raiz, 'src/data/normativa'))) {
  const mod = (await import(f)) as Record<string, unknown>;
  for (const v of Object.values(mod)) {
    if (esMeta(v) && v.estado === 'VERIFICAR') {
      pendientes++;
      console.log(`• ${v.titulo}\n    ${v.fuente}${v.apartado ? ', ' + v.apartado : ''}  [${relative(raiz, f)}]`);
      if (v.notas) console.log(`    Nota: ${v.notas}`);
    }
    // entradas individuales marcadas `verificar: true` dentro de tablas confirmadas
    if (esMeta(v) && v.estado !== 'VERIFICAR' && 'datos' in v && typeof v.datos === 'object' && v.datos !== null) {
      for (const [clave, e] of Object.entries(v.datos as Record<string, unknown>)) {
        if (typeof e === 'object' && e !== null && (e as { verificar?: boolean }).verificar) {
          pendientes++;
          const nota = (e as { nota?: string }).nota;
          console.log(`• ${v.titulo} → entrada "${clave}"\n    ${v.fuente}  [${relative(raiz, f)}]${nota ? `\n    Nota: ${nota}` : ''}`);
        }
      }
    }
  }
}

console.log('\n=== Comentarios // VERIFICAR en el código ===\n');
for (const f of archivos(join(raiz, 'src'))) {
  readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
    if (/\/\/\s*VERIFICAR/.test(l)) {
      pendientes++;
      console.log(`• ${relative(raiz, f)}:${i + 1}  ${l.trim()}`);
    }
  });
}
console.log(`\nTotal pendientes: ${pendientes}\n`);

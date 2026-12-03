import type { MetaNormativa } from '../../data/normativa/esquema';

export interface EntradaCatalogo extends MetaNormativa {
  archivo: string;
  /** Entradas individuales marcadas `verificar` dentro de una tabla confirmada. */
  entradasVerificar: { clave: string; nota?: string }[];
}

const esMeta = (x: unknown): x is MetaNormativa =>
  typeof x === 'object' && x !== null && 'estado' in x && 'fuente' in x && 'id' in x && 'titulo' in x;

/** Recorre los módulos de datos normativos y devuelve sus metadatos. */
export function construirCatalogo(modulos: Record<string, Record<string, unknown>>): EntradaCatalogo[] {
  const vistos = new Set<string>();
  const salida: EntradaCatalogo[] = [];
  for (const [archivo, mod] of Object.entries(modulos)) {
    for (const v of Object.values(mod)) {
      if (!esMeta(v) || vistos.has(v.id)) continue;
      vistos.add(v.id);
      const datos = (v as { datos?: unknown }).datos;
      const entradasVerificar = datos && typeof datos === 'object'
        ? Object.entries(datos as Record<string, unknown>).flatMap(([clave, e]) =>
          typeof e === 'object' && e !== null && (e as { verificar?: boolean }).verificar ? [{ clave, ...((e as { nota?: string }).nota ? { nota: (e as { nota: string }).nota } : {}) }] : [])
        : [];
      const { id, titulo, fuente, apartado, estado, notas, revision } = v;
      salida.push({ id, titulo, fuente, estado, archivo: archivo.replace(/^.*data\/normativa\//, ''), entradasVerificar,
        ...(apartado ? { apartado } : {}), ...(notas ? { notas } : {}), ...(revision ? { revision } : {}) });
    }
  }
  return salida.sort((a, b) => a.archivo.localeCompare(b.archivo) || a.titulo.localeCompare(b.titulo));
}

/** Catálogo de las tablas cargadas en la aplicación. */
export const CATALOGO = construirCatalogo(
  import.meta.glob<Record<string, unknown>>(['../../data/normativa/**/*.ts', '!**/*.test.ts', '!**/esquema.ts'], { eager: true }),
);

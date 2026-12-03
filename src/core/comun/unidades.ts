/**
 * Conversión de unidades. El motor trabaja SIEMPRE en unidades base del SI
 * (V, A, W, var, VA, Ω, m, s), salvo las secciones, que se expresan en mm².
 * La conversión se hace únicamente en la frontera con la interfaz.
 */

export const UNIDADES = {
  potenciaActiva: { W: 1, kW: 1e3, MW: 1e6 },
  potenciaReactiva: { var: 1, kvar: 1e3, Mvar: 1e6 },
  potenciaAparente: { VA: 1, kVA: 1e3, MVA: 1e6 },
  tension: { V: 1, kV: 1e3 },
  intensidad: { A: 1, kA: 1e3 },
  longitud: { m: 1, km: 1e3 },
  impedancia: { 'Ω': 1, 'mΩ': 1e-3 },
  /** Impedancia lineal; base Ω/m. */
  impedanciaLineal: { 'Ω/km': 1e-3, 'mΩ/m': 1e-3, 'Ω/m': 1 },
  tiempo: { s: 1, ms: 1e-3 },
} as const;

export type Magnitud = keyof typeof UNIDADES;
export type UnidadDe<M extends Magnitud> = keyof (typeof UNIDADES)[M] & string;

/** Convierte un valor expresado en `unidad` a la unidad base de la magnitud. */
export function aBase<M extends Magnitud>(magnitud: M, valor: number, unidad: UnidadDe<M>): number {
  const tabla = UNIDADES[magnitud] as Record<string, number>;
  const f = tabla[unidad];
  if (f === undefined) throw new Error(`Unidad desconocida "${unidad}" para ${magnitud}`);
  return valor * f;
}

/** Convierte un valor en unidad base a la unidad indicada. */
export function deBase<M extends Magnitud>(magnitud: M, valor: number, unidad: UnidadDe<M>): number {
  const tabla = UNIDADES[magnitud] as Record<string, number>;
  const f = tabla[unidad];
  if (f === undefined) throw new Error(`Unidad desconocida "${unidad}" para ${magnitud}`);
  return valor / f;
}

export function unidadesDe<M extends Magnitud>(magnitud: M): UnidadDe<M>[] {
  return Object.keys(UNIDADES[magnitud]) as UnidadDe<M>[];
}

/** Utilidades puras para consultar tablas normativas. */

export interface Consulta {
  valor: number;
  /** true si se ha interpolado entre dos valores de la tabla. */
  interpolado: boolean;
  /** true si x estaba fuera del rango de la tabla y se ha tomado el extremo. */
  fueraDeRango: boolean;
}

function claves(tabla: Record<number, number>): number[] {
  return Object.keys(tabla).map(Number).sort((a, b) => a - b);
}

/** Interpolación lineal en una tabla {x: y}. Fuera de rango toma el extremo y lo indica. */
export function interpolar(tabla: Record<number, number>, x: number): Consulta {
  const ks = claves(tabla);
  if (ks.length === 0) throw new Error('Tabla vacía');
  const primero = ks[0]!;
  const ultimo = ks[ks.length - 1]!;
  if (x <= primero) return { valor: tabla[primero]!, interpolado: false, fueraDeRango: x < primero };
  if (x >= ultimo) return { valor: tabla[ultimo]!, interpolado: false, fueraDeRango: x > ultimo };
  for (let i = 1; i < ks.length; i++) {
    const x1 = ks[i]!;
    if (x === x1) return { valor: tabla[x1]!, interpolado: false, fueraDeRango: false };
    if (x < x1) {
      const x0 = ks[i - 1]!;
      const y0 = tabla[x0]!;
      const y1 = tabla[x1]!;
      return { valor: y0 + ((y1 - y0) * (x - x0)) / (x1 - x0), interpolado: true, fueraDeRango: false };
    }
  }
  /* c8 ignore next */
  throw new Error('Interpolación imposible');
}

/**
 * Valor escalonado conservador: toma la clave exacta o, si no existe, la
 * inmediatamente superior (p. ej. 10 circuitos → factor de 12 circuitos).
 * Por encima de la última clave toma la última.
 */
export function escalonSuperior(tabla: Record<number, number>, x: number): Consulta {
  const ks = claves(tabla);
  const k = ks.find((c) => c >= x - 1e-12);
  if (k === undefined) return { valor: tabla[ks[ks.length - 1]!]!, interpolado: false, fueraDeRango: true };
  return { valor: tabla[k]!, interpolado: false, fueraDeRango: false };
}

/** Clave más próxima por debajo o igual (conservador para resistividades crecientes, etc.). */
export function claveInferiorOIgual(ks: number[], x: number): number | undefined {
  let r: number | undefined;
  for (const k of [...ks].sort((a, b) => a - b)) if (k <= x + 1e-12) r = k;
  return r;
}

/** Menor valor de una serie normalizada que sea ≥ x. */
export function normalizadoSuperior(serie: readonly number[], x: number): number | undefined {
  return [...serie].sort((a, b) => a - b).find((v) => v >= x - 1e-9);
}

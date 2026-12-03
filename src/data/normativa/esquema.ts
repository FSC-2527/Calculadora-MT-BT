/**
 * Esquema común de los datos normativos.
 *
 * Cada tabla lleva su fuente y un `estado`:
 *  - 'confirmado': valor contrastado en la transcripción (constantes físicas,
 *    texto literal del REBT, tablas IEC muy difundidas). Revisión final del
 *    técnico igualmente recomendable.
 *  - 'VERIFICAR': valor transcrito de memoria o de fuentes secundarias.
 *    DEBE contrastarse con la norma original antes de dar el cálculo por bueno.
 *    La aplicación muestra un aviso en todo resultado que lo utilice.
 *
 * Al revisar una tabla, cambiar `estado` a 'confirmado' y rellenar `revision`.
 */
export type EstadoDato = 'confirmado' | 'VERIFICAR';

export interface MetaNormativa {
  /** Identificador único y estable. */
  id: string;
  /** Título legible. */
  titulo: string;
  /** Norma de origen, con edición. */
  fuente: string;
  /** Tabla/apartado concreto dentro de la norma. */
  apartado?: string;
  estado: EstadoDato;
  notas?: string;
  /** Quién y cuándo revisó la tabla frente a la norma original. */
  revision?: { por: string; fecha: string };
}

export interface TablaNormativa<T> extends MetaNormativa {
  datos: T;
}

/** Referencia breve "Fuente, apartado" para trazas. */
export function referenciaDe(meta: MetaNormativa): string {
  return meta.apartado ? `${meta.fuente}, ${meta.apartado}` : meta.fuente;
}

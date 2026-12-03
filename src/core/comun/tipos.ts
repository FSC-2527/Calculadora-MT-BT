/**
 * Tipos comunes del motor de cálculo.
 *
 * Todas las funciones de cálculo devuelven un `Resultado<O>` que contiene,
 * además de los valores numéricos, la traza completa (pasos, comprobaciones
 * normativas y avisos). La interfaz, el PDF y el Excel se generan a partir de
 * este mismo objeto, de modo que lo exportado coincide con lo calculado.
 */

export type Sistema = 'monofasico' | 'trifasico';
export type Material = 'Cu' | 'Al';
/** PVC = termoplástico 70 °C; XLPE = termoestable 90 °C (XLPE/EPR). */
export type Aislamiento = 'PVC' | 'XLPE';

/** Paso del desarrollo de un cálculo: símbolo = fórmula = sustitución = valor. */
export interface Paso {
  /** Identificador estable (útil para tests y para encadenar). */
  id: string;
  /** Descripción en lenguaje natural. */
  titulo: string;
  /** Símbolo de la magnitud calculada, en LaTeX (p. ej. `I_b`). */
  simbolo: string;
  /** Fórmula general en LaTeX (lado derecho). Vacía si es un dato de tabla. */
  formula: string;
  /** Fórmula con los valores sustituidos, en LaTeX. */
  sustitucion?: string;
  valor: number;
  unidad: string;
  /** Referencia normativa (p. ej. `ITC-BT-19 ap. 2.2.2`). */
  referencia?: string;
  nota?: string;
}

export type Operador = '<=' | '<' | '>=' | '>';

/** Comprobación frente a un límite normativo (CUMPLE / NO CUMPLE). */
export interface Comprobacion {
  id: string;
  descripcion: string;
  /** Expresión legible en LaTeX, p. ej. `I_b \le I_n`. */
  expresion: string;
  valor: number;
  operador: Operador;
  limite: number;
  unidad: string;
  cumple: boolean;
  referencia: string;
}

export type NivelAviso = 'info' | 'advertencia' | 'verificar';

export interface Aviso {
  nivel: NivelAviso;
  mensaje: string;
  referencia?: string;
}

export interface Resultado<O> {
  valores: O;
  pasos: Paso[];
  comprobaciones: Comprobacion[];
  avisos: Aviso[];
  /** true si todas las comprobaciones cumplen (o no hay comprobaciones). */
  cumple: boolean;
  /** Referencias normativas y tablas utilizadas (sin duplicados). */
  normativa: string[];
}

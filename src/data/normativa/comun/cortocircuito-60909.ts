import type { TablaNormativa } from '../esquema';

/**
 * Factor de tensión c — UNE-EN 60909-0:2016, tabla 1.
 * BT: cmax = 1,05 para redes con tolerancia +6 %; 1,10 para tolerancia +10 %.
 * En España la tolerancia de la tensión de suministro es ±7 % (RD 1955/2000,
 * art. 104), por lo que se adopta cmax = 1,10.
 */
export const FACTOR_C: TablaNormativa<{
  BT: { cmax: number; cmin: number };
  MT: { cmax: number; cmin: number };
}> = {
  id: 'une-en-60909-0-tabla1',
  titulo: 'Factor de tensión c',
  fuente: 'UNE-EN 60909-0:2016',
  apartado: 'Tabla 1',
  estado: 'confirmado',
  notas: 'BT con tolerancia ±7 % → cmax = 1,10 (criterio conservador). MT/AT (>1 kV): cmax = 1,10; cmin = 1,00.',
  datos: {
    BT: { cmax: 1.1, cmin: 0.95 },
    MT: { cmax: 1.1, cmin: 1.0 },
  },
};

/**
 * Temperatura del conductor al final del cortocircuito para el cálculo de la
 * Icc mínima: R = [1 + 0,004·(θe − 20)]·R20 (UNE-EN 60909-0, cálculo de
 * corrientes de cortocircuito mínimas).
 * Por defecto se toma θe = 145 °C, equivalente al factor 1,5 usado por
 * CENELEC TR 50480 para el cálculo de la Icc mínima en BT.
 */
export const TEMPERATURA_ICC_MIN: TablaNormativa<{ coeficiente: number; temperaturaDefecto: number }> = {
  id: 'une-en-60909-temperatura-min',
  titulo: 'Corrección de la resistencia para la Icc mínima',
  fuente: 'UNE-EN 60909-0:2016 / CENELEC TR 50480',
  apartado: 'Corrientes de cortocircuito mínimas',
  estado: 'confirmado',
  revision: { por: 'GUÍA-BT-22 (ed. oct. 2005, rev. 1), cálculo de la longitud máxima protegida (industria.gob.es)', fecha: '2026-12-03' },
  notas: 'GUÍA-BT-22: «Las normas de cálculo de cortocircuitos consideran una temperatura del conductor en cortocircuito de 145 ºC, lo que equivale a dividir '
    + 'el valor de la conductividad a 20 ºC por 1,5» → 1 + 0,004·(145 − 20) = 1,5. Admite justificar otra temperatura con el tiempo de actuación de las protecciones.',
  datos: { coeficiente: 0.004, temperaturaDefecto: 145 },
};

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
  estado: 'VERIFICAR',
  notas: 'Coeficiente 0,004 1/K de la norma (VERIFICAR nº de apartado/ecuación). VERIFICAR la temperatura final por defecto (145 °C → ×1,5).',
  datos: { coeficiente: 0.004, temperaturaDefecto: 145 },
};

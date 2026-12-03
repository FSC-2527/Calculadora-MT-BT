import type { TablaNormativa } from '../esquema';

export type TipoDispositivo = 'PIA' | 'IA-industrial' | 'fusible-gG';
export type CurvaPIA = 'B' | 'C' | 'D';

/** Calibres normalizados (A). */
export const CALIBRES_NORMALIZADOS: TablaNormativa<Record<TipoDispositivo, readonly number[]>> = {
  id: 'calibres-normalizados',
  titulo: 'Intensidades asignadas normalizadas',
  fuente: 'UNE-EN 60898-1 / UNE-EN 60947-2 / UNE-EN 60269-1',
  estado: 'confirmado',
  notas: 'Serie habitual de fabricantes. En interruptores industriales la regulación Ir puede ser continua.',
  datos: {
    PIA: [1, 2, 3, 4, 6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125],
    'IA-industrial': [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600],
    'fusible-gG': [2, 4, 6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250],
  },
};

/**
 * Intensidad convencional de funcionamiento I2 como múltiplo de In.
 * Condición de sobrecarga (UNE-HD 60364-4-43 ap. 433.1): I2 ≤ 1,45·Iz.
 */
export const FACTOR_I2: TablaNormativa<{
  PIA: number;
  'IA-industrial': number;
  'fusible-gG': { hasta: number; factor: number }[];
}> = {
  id: 'intensidad-convencional-I2',
  titulo: 'Intensidad convencional de funcionamiento I2/In',
  fuente: 'UNE-EN 60898-1 (tabla 7) / UNE-EN 60947-2 (tabla 6) / UNE-EN 60269-1 (tabla 2)',
  estado: 'confirmado',
  notas: 'Fusibles gG: 2,1·In (In ≤ 4 A), 1,9·In (4 < In < 16 A), 1,6·In (In ≥ 16 A).',
  datos: {
    PIA: 1.45,
    'IA-industrial': 1.3,
    'fusible-gG': [
      { hasta: 4, factor: 2.1 },
      { hasta: 15.999, factor: 1.9 },
      { hasta: Infinity, factor: 1.6 },
    ],
  },
};

/** Margen de disparo instantáneo (magnético) de los PIA, en múltiplos de In. */
export const DISPARO_MAGNETICO_PIA: TablaNormativa<Record<CurvaPIA, { min: number; max: number }>> = {
  id: 'disparo-instantaneo-60898',
  titulo: 'Intervalo de disparo instantáneo de los PIA',
  fuente: 'UNE-EN 60898-1',
  apartado: 'Tabla 7',
  estado: 'confirmado',
  datos: {
    B: { min: 3, max: 5 },
    C: { min: 5, max: 10 },
    D: { min: 10, max: 20 },
  },
};

/** Tolerancia del disparo magnético en interruptores industriales (UNE-EN 60947-2 ap. 8.3.3.1.2). */
export const TOLERANCIA_MAGNETICO_IA: TablaNormativa<{ tolerancia: number }> = {
  id: 'tolerancia-magnetico-60947',
  titulo: 'Tolerancia del disparo instantáneo de interruptores industriales',
  fuente: 'UNE-EN 60947-2',
  apartado: 'Ap. 8.3.3.1.2',
  estado: 'confirmado',
  notas: '±20 % sobre el valor de regulación Im.',
  datos: { tolerancia: 0.2 },
};

/**
 * Intensidad que asegura la fusión de un fusible gG en 5 s (límite superior de
 * la zona tiempo-corriente). Se usa para comprobar la protección frente al
 * cortocircuito mínimo cuando el aparato es un fusible.
 */
export const FUSIBLE_GG_I5S: TablaNormativa<Record<number, number>> = {
  id: 'fusible-gG-I5s',
  titulo: 'Intensidad de fusión en 5 s de fusibles gG',
  fuente: 'UNE-EN 60269-1 / UNE-HD 60269-2',
  apartado: 'Puertas tiempo-corriente (If a 5 s)',
  estado: 'VERIFICAR',
  notas: 'Valores típicos de la puerta superior a 5 s. Contrastar con la norma o con curvas del fabricante.',
  datos: {
    6: 28, 10: 47, 16: 65, 20: 85, 25: 110, 32: 150, 40: 190, 50: 250, 63: 320, 80: 425,
    100: 580, 125: 715, 160: 950, 200: 1250, 250: 1650, 315: 2200, 400: 2840, 500: 3800, 630: 5100,
  },
};

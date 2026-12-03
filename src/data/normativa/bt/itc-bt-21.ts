import type { TablaNormativa } from '../esquema';

const REVISION = { por: 'Transcripción del texto de la ITC-BT-21 (copia PLC Madrid)', fecha: '2026-12-03' };

export type TipoCanalizacion = 'superficie' | 'empotrada' | 'aire' | 'enterrada';

export interface TablaTubos {
  etiqueta: string;
  apartado: string;
  /** Número de conductores de cada columna (en enterradas, la primera columna es "hasta 6"). */
  columnas: number[];
  /** sección → diámetro exterior por columna (null = no admitido / "--"). */
  filas: Record<number, (number | null)[]>;
  /** Factor sección interior / sección ocupada para más conductores o secciones distintas. */
  factor: number;
}

export const TUBOS_ITC_BT_21: TablaNormativa<Record<TipoCanalizacion, TablaTubos>> = {
  id: 'itc-bt-21-tubos',
  titulo: 'Diámetros exteriores mínimos de los tubos',
  fuente: 'ITC-BT-21 (RD 842/2002)',
  apartado: 'Tablas 2, 5, 7 y 9',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Fuera de tabla (más conductores o secciones distintas): sección interior ≥ 2,5 (superficie), 3 (empotrada) o 4 (aire y enterrada) veces la ocupada.',
  datos: {
    superficie: {
      etiqueta: 'Canalización fija en superficie', apartado: 'Ap. 1.2.1, Tabla 2', columnas: [1, 2, 3, 4, 5], factor: 2.5,
      filas: {
        1.5: [12, 12, 16, 16, 16], 2.5: [12, 12, 16, 16, 20], 4: [12, 16, 20, 20, 20], 6: [12, 16, 20, 20, 25],
        10: [16, 20, 25, 32, 32], 16: [16, 25, 32, 32, 32], 25: [20, 32, 32, 40, 40], 35: [25, 32, 40, 40, 50],
        50: [25, 40, 50, 50, 50], 70: [32, 40, 50, 63, 63], 95: [32, 50, 63, 63, 75], 120: [40, 50, 63, 75, 75],
        150: [40, 63, 75, 75, null], 185: [50, 63, 75, null, null], 240: [50, 75, null, null, null],
      },
    },
    empotrada: {
      etiqueta: 'Canalización empotrada', apartado: 'Ap. 1.2.2, Tabla 5', columnas: [1, 2, 3, 4, 5], factor: 3,
      filas: {
        1.5: [12, 12, 16, 16, 20], 2.5: [12, 16, 20, 20, 20], 4: [12, 16, 20, 20, 25], 6: [12, 16, 25, 25, 25],
        10: [16, 25, 25, 32, 32], 16: [20, 25, 32, 32, 40], 25: [25, 32, 40, 40, 50], 35: [25, 40, 40, 50, 50],
        50: [32, 40, 50, 50, 63], 70: [32, 50, 63, 63, 63], 95: [40, 50, 63, 75, 75], 120: [40, 63, 75, 75, null],
        150: [50, 63, 75, null, null], 185: [50, 75, null, null, null], 240: [63, 75, null, null, null],
      },
    },
    aire: {
      etiqueta: 'Canalización aérea o con tubos al aire', apartado: 'Ap. 1.2.3, Tabla 7', columnas: [1, 2, 3, 4, 5], factor: 4,
      filas: {
        1.5: [12, 12, 16, 16, 20], 2.5: [12, 16, 20, 20, 20], 4: [12, 16, 20, 20, 25], 6: [12, 16, 25, 25, 25],
        10: [16, 25, 25, 32, 32], 16: [20, 25, 32, 32, 40],
      },
    },
    enterrada: {
      etiqueta: 'Canalización enterrada', apartado: 'Ap. 1.2.4, Tabla 9', columnas: [6, 7, 8, 9, 10], factor: 4,
      filas: {
        1.5: [25, 32, 32, 32, 32], 2.5: [32, 32, 40, 40, 40], 4: [40, 40, 40, 40, 50], 6: [50, 50, 50, 63, 63],
        10: [63, 63, 63, 75, 75], 16: [63, 75, 75, 75, 90], 25: [90, 90, 90, 110, 110], 35: [90, 110, 110, 110, 125],
        50: [110, 110, 125, 125, 140], 70: [125, 125, 140, 160, 160], 95: [140, 140, 160, 160, 180],
        120: [160, 160, 180, 180, 200], 150: [180, 180, 200, 200, 225], 185: [180, 200, 225, 225, 250],
        240: [225, 225, 250, 250, null],
      },
    },
  },
};

/** Diámetros exteriores comerciales de tubos (mm), para sugerir el normalizado superior. */
export const DIAMETROS_TUBO_COMERCIALES: readonly number[] = [12, 16, 20, 25, 32, 40, 50, 63, 75, 90, 110, 125, 140, 160, 180, 200, 225, 250];

/**
 * Diámetro interior aproximado (mm) por diámetro exterior, para el método de
 * superficies. Tubos curvables corrugados (≤ 63) y de doble pared enterrados (≥ 75).
 */
export const DIAMETRO_INTERIOR_TUBO: TablaNormativa<Record<number, number>> = {
  id: 'tubos-diametro-interior',
  titulo: 'Diámetro interior aproximado de tubos',
  fuente: 'Catálogos de fabricantes / UNE-EN 61386',
  estado: 'VERIFICAR',
  notas: 'Valores típicos; el interior real depende del tipo de tubo. Comprobar con el catálogo del tubo elegido.',
  datos: { 16: 10.7, 20: 14.1, 25: 18.3, 32: 24.3, 40: 31.2, 50: 39.6, 63: 52.6, 75: 64, 90: 76, 110: 94, 125: 107, 140: 120, 160: 138, 180: 155, 200: 172, 225: 194, 250: 216 },
};

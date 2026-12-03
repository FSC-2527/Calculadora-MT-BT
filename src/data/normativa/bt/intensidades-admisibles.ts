import type { TablaNormativa } from '../esquema';

/**
 * Intensidades admisibles (A) en régimen permanente — UNE-HD 60364-5-52:2014, Anexo B.
 *
 * Condiciones de referencia: temperatura del aire 30 °C. Cobre: tablas detalladas B.52.x; aluminio: tabla resumen A.52-1 (al final del archivo).
 * La temperatura española de referencia (40 °C en aire, ITC-BT-19 ap. 2.2.3)
 * se obtiene aplicando el factor de corrección por temperatura (tabla B.52.14).
 *
 * Métodos de instalación (tabla B.52.1):
 *  A1 Conductores aislados en tubo en pared térmicamente aislante.
 *  A2 Cable multiconductor en tubo en pared térmicamente aislante.
 *  B1 Conductores aislados en tubo sobre pared de madera o mampostería (o empotrado).
 *  B2 Cable multiconductor en tubo sobre pared de madera o mampostería.
 *  C  Cable uni o multiconductor sobre pared de madera o mampostería.
 *  E  Cable multiconductor al aire libre (bandeja perforada, distancia a pared ≥ 0,3·D).
 *
 * Columnas E: tablas B.52.10 (PVC) y B.52.12 (XLPE).
 */

export type MetodoAire = 'A1' | 'A2' | 'B1' | 'B2' | 'C' | 'E';
export const METODOS_AIRE: readonly MetodoAire[] = ['A1', 'A2', 'B1', 'B2', 'C', 'E'];

/** Fila: [sección mm², A1, A2, B1, B2, C, E] */
type Fila = readonly [number, number, number, number, number, number, number];

export interface TablaIz {
  columnas: readonly MetodoAire[];
  filas: readonly Fila[];
}

const COLS = METODOS_AIRE;

const comun = {
  fuente: 'UNE-HD 60364-5-52:2014',
  notas: 'Cobre. Aire a 30 °C. Comparadas con la tabla resumen A.52-1 de la UNE 20460-5-523:2004: coinciden en los métodos A1, A2 y B1 (3 cargados) y E (XLPE2) y difieren ≤ 11 % en el resto, por el redondeo de la tabla resumen.',
} as const;

export const IZ_CU_PVC_2: TablaNormativa<TablaIz> = {
  ...comun,
  id: 'une-hd-60364-5-52-B52.2',
  titulo: 'Iz Cu PVC, 2 conductores cargados',
  apartado: 'Tablas B.52.2 y B.52.10',
  estado: 'VERIFICAR',
  datos: {
    columnas: COLS,
    filas: [
      [1.5, 14.5, 14, 17.5, 16.5, 19.5, 22],
      [2.5, 19.5, 18.5, 24, 23, 27, 30],
      [4, 26, 25, 32, 30, 36, 40],
      [6, 34, 32, 41, 38, 46, 51],
      [10, 46, 43, 57, 52, 63, 70],
      [16, 61, 57, 76, 69, 85, 94],
      [25, 80, 75, 101, 90, 112, 119],
      [35, 99, 92, 125, 111, 138, 148],
      [50, 119, 110, 151, 133, 168, 180],
      [70, 151, 139, 192, 168, 213, 232],
      [95, 182, 167, 232, 201, 258, 282],
      [120, 210, 192, 269, 232, 299, 328],
      [150, 240, 219, 300, 258, 344, 379],
      [185, 273, 248, 341, 294, 392, 434],
      [240, 321, 291, 400, 344, 461, 514],
      [300, 367, 334, 458, 394, 530, 593],
    ],
  },
};

export const IZ_CU_PVC_3: TablaNormativa<TablaIz> = {
  ...comun,
  id: 'une-hd-60364-5-52-B52.3',
  titulo: 'Iz Cu PVC, 3 conductores cargados',
  apartado: 'Tablas B.52.3 y B.52.10',
  estado: 'VERIFICAR',
  datos: {
    columnas: COLS,
    filas: [
      [1.5, 13.5, 13, 15.5, 15, 17.5, 18.5],
      [2.5, 18, 17.5, 21, 20, 24, 25],
      [4, 24, 23, 28, 27, 32, 34],
      [6, 31, 29, 36, 34, 41, 43],
      [10, 42, 39, 50, 46, 57, 60],
      [16, 56, 52, 68, 62, 76, 80],
      [25, 73, 68, 89, 80, 96, 101],
      [35, 89, 83, 110, 99, 119, 126],
      [50, 108, 99, 134, 118, 144, 153],
      [70, 136, 125, 171, 149, 184, 196],
      [95, 164, 150, 207, 179, 223, 238],
      [120, 188, 172, 239, 206, 259, 276],
      [150, 216, 196, 262, 225, 299, 319],
      [185, 245, 223, 296, 255, 341, 364],
      [240, 286, 261, 346, 297, 403, 430],
      [300, 328, 298, 394, 339, 464, 497],
    ],
  },
};

export const IZ_CU_XLPE_2: TablaNormativa<TablaIz> = {
  ...comun,
  id: 'une-hd-60364-5-52-B52.4',
  titulo: 'Iz Cu XLPE/EPR, 2 conductores cargados',
  apartado: 'Tablas B.52.4 y B.52.12',
  estado: 'VERIFICAR',
  datos: {
    columnas: COLS,
    filas: [
      [1.5, 19, 18.5, 23, 22, 24, 26],
      [2.5, 26, 25, 31, 30, 33, 36],
      [4, 35, 33, 42, 40, 45, 49],
      [6, 45, 42, 54, 51, 58, 63],
      [10, 61, 57, 75, 69, 80, 86],
      [16, 81, 76, 100, 91, 107, 115],
      [25, 106, 99, 133, 119, 138, 149],
      [35, 131, 121, 164, 146, 171, 185],
      [50, 158, 145, 198, 175, 209, 225],
      [70, 200, 183, 253, 221, 269, 289],
      [95, 241, 220, 306, 265, 328, 352],
      [120, 278, 253, 354, 305, 382, 410],
      [150, 318, 290, 393, 334, 441, 473],
      [185, 362, 329, 449, 384, 506, 542],
      [240, 424, 386, 528, 459, 599, 641],
      [300, 486, 442, 603, 532, 693, 741],
    ],
  },
};

export const IZ_CU_XLPE_3: TablaNormativa<TablaIz> = {
  ...comun,
  id: 'une-hd-60364-5-52-B52.5',
  titulo: 'Iz Cu XLPE/EPR, 3 conductores cargados',
  apartado: 'Tablas B.52.5 y B.52.12',
  estado: 'VERIFICAR',
  datos: {
    columnas: COLS,
    filas: [
      [1.5, 17, 16.5, 20, 19.5, 22, 23],
      [2.5, 23, 22, 28, 26, 30, 32],
      [4, 31, 30, 37, 35, 40, 42],
      [6, 40, 38, 48, 44, 52, 54],
      [10, 54, 51, 66, 60, 71, 75],
      [16, 73, 68, 88, 80, 96, 100],
      [25, 95, 89, 117, 105, 119, 127],
      [35, 117, 109, 144, 128, 147, 158],
      [50, 141, 130, 175, 154, 179, 192],
      [70, 179, 164, 222, 194, 229, 246],
      [95, 216, 197, 269, 233, 278, 298],
      [120, 249, 227, 312, 268, 322, 346],
      [150, 285, 259, 342, 300, 371, 399],
      [185, 324, 295, 384, 340, 424, 456],
      [240, 380, 346, 450, 398, 500, 538],
      [300, 435, 396, 514, 455, 576, 621],
    ],
  },
};

/*
 * ALUMINIO — tabla resumen A.52-1 de la UNE 20460-5-523:2004 (aire 30 °C).
 * Las tablas detalladas B.52.2 a B.52.13 de la UNE-HD 60364-5-52:2014 no son de
 * acceso libre. Para cada método y aislamiento se toma la columna de la tabla
 * resumen que reproduce los valores del cobre de las tablas detalladas (mapa
 * COLUMNA_A52_1); el resultado se aparta de las tablas detalladas hasta ±10 %.
 */
const comunAl = {
  fuente: 'UNE 20460-5-523:2004',
  notas: 'Aluminio. Aire a 30 °C. Tabla resumen A.52-1 (transcripción de la guía «Aplicación de las tablas de la UNE 20460-5-523:2004», PLC Madrid). '
    + 'La UNE-HD 60364-5-52:2014 vigente da valores detallados que pueden diferir hasta ±10 %: contrastar con la norma o con el fabricante.',
} as const;

/** Columna de la tabla A.52-1 equivalente a cada método (ajustada con los valores del cobre). */
export const COLUMNA_A52_1: Record<'PVC2' | 'PVC3' | 'XLPE2' | 'XLPE3', Record<MetodoAire, number>> = {
  PVC2: { A1: 4, A2: 3, B1: 7, B2: 5, C: 8, E: 9 },
  PVC3: { A1: 3, A2: 2, B1: 5, B2: 4, C: 6, E: 7 },
  XLPE2: { A1: 7, A2: 6, B1: 10, B2: 9, C: 11, E: 12 },
  XLPE3: { A1: 6, A2: 5, B1: 8, B2: 7, C: 9, E: 10 },
};

export const IZ_AL_PVC_2: TablaNormativa<TablaIz> = {
  ...comunAl,
  id: 'une-20460-5-523-A52-1-al-pvc2',
  titulo: 'Iz Al PVC, 2 conductores cargados',
  apartado: 'Tabla A.52-1 (equivalente a la B.52.2 para Al)',
  estado: 'VERIFICAR',
  datos: {
    columnas: COLS,
    filas: [
      [2.5, 15, 14, 19.5, 16.5, 21, 23],
      [4, 20, 18.5, 26, 22, 28, 31],
      [6, 26, 24, 33, 28, 36, 39],
      [10, 36, 32, 46, 39, 49, 54],
      [16, 48, 43, 61, 53, 66, 73],
      [25, 63, 57, 78, 70, 83, 90],
      [35, NaN, NaN, 96, 86, 103, 112],
      [50, NaN, NaN, 117, 104, 125, 136],
      [70, NaN, NaN, 150, 133, 160, 174],
      [95, NaN, NaN, 183, 161, 195, 211],
      [120, NaN, NaN, 212, 186, 226, 245],
      [150, NaN, NaN, 245, NaN, 261, 283],
      [185, NaN, NaN, 280, NaN, 298, 323],
      [240, NaN, NaN, 330, NaN, 352, 382],
    ],
  },
};

export const IZ_AL_PVC_3: TablaNormativa<TablaIz> = {
  ...comunAl,
  id: 'une-20460-5-523-A52-1-al-pvc3',
  titulo: 'Iz Al PVC, 3 conductores cargados',
  apartado: 'Tabla A.52-1 (equivalente a la B.52.3 para Al)',
  estado: 'VERIFICAR',
  datos: {
    columnas: COLS,
    filas: [
      [2.5, 14, 13.5, 16.5, 15, 18.5, 19.5],
      [4, 18.5, 17.5, 22, 20, 25, 26],
      [6, 24, 23, 28, 26, 32, 33],
      [10, 32, 31, 39, 36, 44, 46],
      [16, 43, 41, 53, 48, 58, 61],
      [25, 57, 53, 70, 63, 73, 78],
      [35, NaN, NaN, 86, NaN, 90, 96],
      [50, NaN, NaN, 104, NaN, 110, 117],
      [70, NaN, NaN, 133, NaN, 140, 150],
      [95, NaN, NaN, 161, NaN, 170, 183],
      [120, NaN, NaN, 186, NaN, 197, 212],
      [150, NaN, NaN, NaN, NaN, 226, 245],
      [185, NaN, NaN, NaN, NaN, 256, 280],
      [240, NaN, NaN, NaN, NaN, 300, 330],
    ],
  },
};

export const IZ_AL_XLPE_2: TablaNormativa<TablaIz> = {
  ...comunAl,
  id: 'une-20460-5-523-A52-1-al-xlpe2',
  titulo: 'Iz Al XLPE/EPR, 2 conductores cargados',
  apartado: 'Tabla A.52-1 (equivalente a la B.52.4 para Al)',
  estado: 'VERIFICAR',
  datos: {
    columnas: COLS,
    filas: [
      [2.5, 19.5, 18.5, 24, 23, 26, 28],
      [4, 26, 25, 32, 31, 35, 38],
      [6, 33, 32, 42, 39, 45, 49],
      [10, 46, 44, 58, 54, 62, 67],
      [16, 61, 58, 77, 73, 84, 91],
      [25, 78, 73, 97, 90, 101, 108],
      [35, 96, 90, 120, 112, 126, 135],
      [50, 117, 110, 146, 136, 154, 164],
      [70, 150, 140, 187, 174, 198, 211],
      [95, 183, 170, 227, 211, 241, 257],
      [120, 212, 197, 263, 245, 280, 300],
      [150, 245, 226, 304, 283, 324, 346],
      [185, 280, 256, 347, 323, 371, 397],
      [240, 330, 300, 409, 382, 439, 470],
    ],
  },
};

export const IZ_AL_XLPE_3: TablaNormativa<TablaIz> = {
  ...comunAl,
  id: 'une-20460-5-523-A52-1-al-xlpe3',
  titulo: 'Iz Al XLPE/EPR, 3 conductores cargados',
  apartado: 'Tabla A.52-1 (equivalente a la B.52.5 para Al)',
  estado: 'VERIFICAR',
  datos: {
    columnas: COLS,
    filas: [
      [2.5, 18.5, 16.5, 21, 19.5, 23, 24],
      [4, 25, 22, 28, 26, 31, 32],
      [6, 32, 28, 36, 33, 39, 42],
      [10, 44, 39, 49, 46, 54, 58],
      [16, 58, 53, 66, 61, 73, 77],
      [25, 73, 70, 83, 78, 90, 97],
      [35, 90, 86, 103, 96, 112, 120],
      [50, 110, 104, 125, 117, 136, 146],
      [70, 140, 133, 160, 150, 174, 187],
      [95, 170, 161, 195, 183, 211, 227],
      [120, 197, 186, 226, 212, 245, 263],
      [150, 226, NaN, 261, 245, 283, 304],
      [185, 256, NaN, 298, 280, 323, 347],
      [240, 300, NaN, 352, 330, 382, 409],
    ],
  },
};

import type { TablaNormativa } from '../esquema';

/**
 * Intensidades admisibles (A) en régimen permanente — UNE-HD 60364-5-52:2014, Anexo B.
 *
 * Condiciones de referencia: temperatura del aire 30 °C, conductores de COBRE.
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
  notas: 'Cobre. Aire a 30 °C. Para el aluminio aún no se han cargado tablas (pendiente).',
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

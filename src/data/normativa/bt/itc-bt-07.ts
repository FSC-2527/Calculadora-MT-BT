import type { TablaNormativa } from '../esquema';
import type { Material } from '../../../core/comun/tipos';

/**
 * Redes subterráneas de distribución en BT — ITC-BT-07 (RD 842/2002).
 * Valores transcritos del texto de la ITC-BT-07 (copia publicada por PLC Madrid
 * del texto del BOE), contrastados el 03/12/2026.
 */

const REVISION = { por: 'Transcripción del texto de la ITC-BT-07 (copia PLC Madrid del BOE)', fecha: '2026-12-03' };

/** Disposición del cable: terna de unipolares o un cable tripolar/tetrapolar. */
export type DisposicionCable = 'unipolares' | 'multipolar';
/** Columnas de aislamiento de la ITC-BT-07. */
export type AislamientoITC07 = 'XLPE' | 'EPR' | 'PVC';

type FilaIz = readonly [number, number, number, number, number | null, number | null, number | null];
/** [sección, XLPE terna, EPR terna, PVC terna, XLPE tripolar, EPR tripolar, PVC tripolar] */
export interface TablaIzITC07 { filas: readonly FilaIz[] }

export function izITC07(t: TablaIzITC07, seccion: number, disp: DisposicionCable, ais: AislamientoITC07): number | undefined {
  const f = t.filas.find((x) => x[0] === seccion);
  if (!f) return undefined;
  const col = (disp === 'unipolares' ? 1 : 4) + (['XLPE', 'EPR', 'PVC'] as const).indexOf(ais);
  return f[col] ?? undefined;
}

/** Condiciones tipo enterradas (ap. 3.1.2.1). */
export const ITC_BT_07_REFERENCIA = {
  temperaturaTerreno: 25,
  resistividadTermica: 1.0,
  profundidad: 0.7,
  temperaturaAire: 40,
} as const;

export const IZ_ITC_BT_07_ENTERRADO: TablaNormativa<Record<Material, TablaIzITC07>> = {
  id: 'itc-bt-07-iz-enterrado',
  titulo: 'Iz cables 0,6/1 kV directamente enterrados',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tablas 4 (Al) y 5 (Cu)',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Terreno a 25 °C, 1 K·m/W, 0,70 m. Dos unipolares o un bipolar: × 1,225 (notas 2 y 3).',
  datos: {
    Al: { filas: [
      [16, 97, 94, 86, 90, 86, 76], [25, 125, 120, 110, 115, 110, 98], [35, 150, 145, 130, 140, 135, 120],
      [50, 180, 175, 155, 165, 160, 140], [70, 220, 215, 190, 205, 220, 170], [95, 260, 255, 225, 240, 235, 210],
      [120, 295, 290, 260, 275, 270, 235], [150, 330, 325, 290, 310, 305, 265], [185, 375, 365, 325, 350, 345, 300],
      [240, 430, 420, 380, 405, 395, 350], [300, 485, 475, 430, 460, 445, 395], [400, 550, 540, 480, 520, 500, 445],
      [500, 615, 605, 525, null, null, null], [630, 690, 680, 600, null, null, null],
    ] },
    Cu: { filas: [
      [6, 72, 70, 63, 66, 64, 56], [10, 96, 94, 85, 88, 85, 75], [16, 125, 120, 110, 115, 110, 97],
      [25, 160, 155, 140, 150, 140, 125], [35, 190, 185, 170, 180, 175, 150], [50, 230, 225, 200, 215, 205, 180],
      [70, 280, 270, 245, 260, 250, 220], [95, 335, 325, 290, 310, 305, 265], [120, 380, 375, 335, 355, 350, 305],
      [150, 425, 415, 370, 400, 390, 340], [185, 480, 470, 420, 450, 440, 385], [240, 550, 540, 485, 520, 505, 445],
      [300, 620, 610, 550, 590, 565, 505], [400, 705, 690, 615, 665, 645, 570],
      [500, 790, 775, 685, null, null, null], [630, 885, 870, 770, null, null, null],
    ] },
  },
};

export const IZ_ITC_BT_07_GALERIA: TablaNormativa<Record<Material, TablaIzITC07>> = {
  id: 'itc-bt-07-iz-galeria',
  titulo: 'Iz cables 0,6/1 kV al aire en galerías ventiladas',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tablas 11 (Al) y 12 (Cu)',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Aire a 40 °C, una terna o un cable trifásico, disposición con eficaz renovación del aire.',
  datos: {
    Al: { filas: [
      [16, 67, 65, 55, 64, 63, 51], [25, 93, 90, 75, 85, 82, 68], [35, 115, 110, 90, 105, 100, 82],
      [50, 140, 135, 115, 130, 125, 100], [70, 180, 175, 145, 165, 155, 130], [95, 220, 215, 180, 205, 195, 160],
      [120, 260, 255, 215, 235, 225, 185], [150, 300, 290, 245, 275, 260, 215], [185, 350, 345, 285, 315, 300, 245],
      [240, 420, 400, 340, 370, 360, 290], [300, 480, 465, 390, 425, 405, 335], [400, 560, 545, 455, 505, 475, 385],
      [500, 645, 625, 520, null, null, null], [630, 740, 715, 600, null, null, null],
    ] },
    Cu: { filas: [
      [6, 46, 45, 38, 44, 43, 36], [10, 64, 62, 53, 61, 60, 50], [16, 86, 83, 71, 82, 80, 65],
      [25, 120, 115, 96, 110, 105, 87], [35, 145, 140, 115, 135, 130, 105], [50, 180, 175, 145, 165, 160, 130],
      [70, 230, 225, 185, 210, 220, 165], [95, 285, 280, 235, 260, 250, 205], [120, 335, 325, 275, 300, 290, 240],
      [150, 385, 375, 315, 350, 335, 275], [185, 450, 440, 365, 400, 385, 315], [240, 535, 515, 435, 475, 460, 370],
      [300, 615, 595, 500, 545, 520, 425], [400, 720, 700, 585, 645, 610, 495],
      [500, 825, 800, 665, null, null, null], [630, 950, 915, 765, null, null, null],
    ] },
  },
};

/** Factor por temperatura del terreno (tabla 6). Clave externa: temperatura de servicio. */
export const FACTOR_TEMPERATURA_TERRENO_ITC_BT_07: TablaNormativa<Record<90 | 70, Record<number, number>>> = {
  id: 'itc-bt-07-temperatura-terreno',
  titulo: 'Factor de corrección por temperatura del terreno (base 25 °C)',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tabla 6',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Fuera de tabla: F = √((θs − θt)/(θs − 25)).',
  datos: {
    90: { 10: 1.11, 15: 1.07, 20: 1.04, 25: 1, 30: 0.96, 35: 0.92, 40: 0.88, 45: 0.83, 50: 0.78 },
    70: { 10: 1.15, 15: 1.11, 20: 1.05, 25: 1, 30: 0.94, 35: 0.88, 40: 0.82, 45: 0.75, 50: 0.67 },
  },
};

/** Factor por temperatura del aire en galerías (tabla 13, base 40 °C). */
export const FACTOR_TEMPERATURA_AIRE_ITC_BT_07: TablaNormativa<Record<90 | 70, Record<number, number>>> = {
  id: 'itc-bt-07-temperatura-aire',
  titulo: 'Factor de corrección por temperatura del aire (base 40 °C)',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tabla 13',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Fuera de tabla: F = √((θs − θa)/(θs − 40)). En canales o galerías pequeñas considerar +15 K.',
  datos: {
    90: { 10: 1.27, 15: 1.22, 20: 1.18, 25: 1.14, 30: 1.1, 35: 1.05, 40: 1, 45: 0.95, 50: 0.9, 55: 0.84, 60: 0.77 },
    70: { 10: 1.41, 15: 1.35, 20: 1.29, 25: 1.22, 30: 1.15, 35: 1.08, 40: 1, 45: 0.91, 50: 0.81, 55: 0.71, 60: 0.58 },
  },
};

export const FACTOR_RESISTIVIDAD_ITC_BT_07: TablaNormativa<Record<DisposicionCable, Record<number, number>>> = {
  id: 'itc-bt-07-resistividad',
  titulo: 'Factor de corrección por resistividad térmica del terreno (base 1 K·m/W)',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tabla 7',
  estado: 'confirmado',
  revision: REVISION,
  datos: {
    unipolares: { 0.8: 1.09, 0.85: 1.06, 0.9: 1.04, 1.0: 1.0, 1.1: 0.96, 1.2: 0.93, 1.4: 0.87, 1.65: 0.81, 2.0: 0.75, 2.5: 0.68, 2.8: 0.66 },
    multipolar: { 0.8: 1.07, 0.85: 1.05, 0.9: 1.03, 1.0: 1.0, 1.1: 0.97, 1.2: 0.94, 1.4: 0.89, 1.65: 0.84, 2.0: 0.78, 2.5: 0.71, 2.8: 0.69 },
  },
};

export const FACTOR_PROFUNDIDAD_ITC_BT_07: TablaNormativa<Record<number, number>> = {
  id: 'itc-bt-07-profundidad',
  titulo: 'Factor de corrección por profundidad de instalación (base 0,70 m)',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tabla 9',
  estado: 'confirmado',
  revision: REVISION,
  datos: { 0.4: 1.03, 0.5: 1.02, 0.6: 1.01, 0.7: 1.0, 0.8: 0.99, 0.9: 0.98, 1.0: 0.97, 1.2: 0.95 },
};

/** Clave externa: separación entre cables o ternas (m), 0 = en contacto. Clave interna: nº de cables o ternas. */
export const FACTOR_AGRUPAMIENTO_ITC_BT_07: TablaNormativa<Record<number, Record<number, number>>> = {
  id: 'itc-bt-07-agrupamiento',
  titulo: 'Factor de corrección por agrupamiento de cables trifásicos o ternas enterradas',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tabla 8',
  estado: 'confirmado',
  revision: REVISION,
  datos: {
    0: { 1: 1, 2: 0.8, 3: 0.7, 4: 0.64, 5: 0.6, 6: 0.56, 8: 0.53, 10: 0.5, 12: 0.47 },
    0.07: { 1: 1, 2: 0.85, 3: 0.75, 4: 0.68, 5: 0.64, 6: 0.6, 8: 0.56, 10: 0.53, 12: 0.5 },
    0.1: { 1: 1, 2: 0.85, 3: 0.76, 4: 0.69, 5: 0.65, 6: 0.62, 8: 0.58, 10: 0.55, 12: 0.53 },
    0.15: { 1: 1, 2: 0.87, 3: 0.77, 4: 0.72, 5: 0.68, 6: 0.66, 8: 0.62, 10: 0.59, 12: 0.57 },
    0.2: { 1: 1, 2: 0.88, 3: 0.79, 4: 0.74, 5: 0.7, 6: 0.68, 8: 0.64, 10: 0.62, 12: 0.6 },
    0.25: { 1: 1, 2: 0.89, 3: 0.8, 4: 0.76, 5: 0.72, 6: 0.7, 8: 0.66, 10: 0.64, 12: 0.62 },
  },
};

export const FACTOR_BAJO_TUBO_ITC_BT_07: TablaNormativa<{ ternaEnTubo: number; cuatroUnipolaresEnTubos: number; factorDosUnipolares: number }> = {
  id: 'itc-bt-07-bajo-tubo',
  titulo: 'Factores para cables bajo tubo y para dos unipolares',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Ap. 3.1.3 y notas de las tablas 4 y 5',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Un circuito por tubo. Tubos ≤ 15 m rellenos con aglomerados especiales: sin factor. Agrupaciones de tubos: estudio específico.',
  datos: { ternaEnTubo: 0.8, cuatroUnipolaresEnTubos: 0.9, factorDosUnipolares: 1.225 },
};

/** Sección mínima del neutro en redes de distribución de 4 conductores (tabla 1). */
export const NEUTRO_ITC_BT_07: TablaNormativa<{ cu: Record<number, number>; al: Record<number, number> }> = {
  id: 'itc-bt-07-neutro',
  titulo: 'Sección mínima del neutro en redes subterráneas de 4 conductores',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tabla 1',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Con 2 o 3 conductores, el neutro igual a la fase. Sección mínima de fase: 6 mm² Cu y 16 mm² Al.',
  datos: {
    cu: { 6: 6, 10: 10, 16: 10, 25: 16, 35: 16, 50: 25, 70: 35, 95: 50, 120: 70, 150: 70, 185: 95, 240: 120, 300: 150, 400: 185 },
    al: { 16: 16, 25: 16, 35: 16, 50: 25, 70: 35, 95: 50, 120: 70, 150: 70, 185: 95, 240: 120, 300: 150, 400: 185 },
  },
};

/** Densidad de corriente de cortocircuito admisible (A/mm²) — tablas 16 y 17. */
export const DENSIDAD_CC_ITC_BT_07: TablaNormativa<Record<Material, Record<'XLPE' | 'PVC' | 'PVC>300', Record<number, number>>>> = {
  id: 'itc-bt-07-densidad-cc',
  titulo: 'Densidad de corriente de cortocircuito admisible',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tablas 16 (Al) y 17 (Cu)',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Clave: duración del cortocircuito (s).',
  datos: {
    Al: {
      XLPE: { 0.1: 294, 0.2: 203, 0.3: 170, 0.5: 132, 1: 93, 1.5: 76, 2: 66, 2.5: 59, 3: 54 },
      PVC: { 0.1: 237, 0.2: 168, 0.3: 137, 0.5: 106, 1: 75, 1.5: 61, 2: 53, 2.5: 47, 3: 43 },
      'PVC>300': { 0.1: 211, 0.2: 150, 0.3: 122, 0.5: 94, 1: 67, 1.5: 54, 2: 47, 2.5: 42, 3: 39 },
    },
    Cu: {
      XLPE: { 0.1: 449, 0.2: 318, 0.3: 259, 0.5: 201, 1: 142, 1.5: 116, 2: 100, 2.5: 90, 3: 82 },
      PVC: { 0.1: 364, 0.2: 257, 0.3: 210, 0.5: 163, 1: 115, 1.5: 94, 2: 81, 2.5: 73, 3: 66 },
      'PVC>300': { 0.1: 322, 0.2: 228, 0.3: 186, 0.5: 144, 1: 102, 1.5: 83, 2: 72, 2.5: 64, 3: 59 },
    },
  },
};

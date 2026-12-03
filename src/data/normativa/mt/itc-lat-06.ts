import type { TablaNormativa } from '../esquema';
import type { Material } from '../../../core/comun/tipos';

const REVISION = { por: 'Transcripción del texto consolidado del RD 223/2008, ITC-LAT 06 (boe.es, BOE-A-2008-5269)', fecha: '2026-12-03' };

export type AislamientoMT = 'EPR' | 'XLPE' | 'HEPR';
export type InstalacionMT = 'enterrado' | 'tubo' | 'aire';

/** Tabla 5: temperaturas máximas asignadas al conductor (°C). HEPR: 105 °C para Uo/U ≤ 18/30 kV. */
export const TEMPERATURAS_MT: TablaNormativa<Record<AislamientoMT, { servicio: number; cortocircuito: number }>> = {
  id: 'itc-lat-06-tabla5',
  titulo: 'Temperatura máxima asignada al conductor (aislamiento seco)',
  fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Ap. 6.1.1, Tabla 5',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'HEPR: 105 °C para Uo/U ≤ 18/30 kV (90 °C por encima). Cortocircuito t ≤ 5 s.',
  datos: { EPR: { servicio: 90, cortocircuito: 250 }, XLPE: { servicio: 90, cortocircuito: 250 }, HEPR: { servicio: 105, cortocircuito: 250 } },
};

type FilaIz = Record<AislamientoMT, Record<Material, number>>;
const fila = (eCu: number, eAl: number, xCu: number, xAl: number, hCu: number, hAl: number): FilaIz =>
  ({ EPR: { Cu: eCu, Al: eAl }, XLPE: { Cu: xCu, Al: xAl }, HEPR: { Cu: hCu, Al: hAl } });

/** Tablas 6, 12 y 13: Iz (A) de ternas de unipolares hasta 18/30 kV. */
export const IZ_ITC_LAT_06: TablaNormativa<Record<InstalacionMT, Record<number, FilaIz>>> = {
  id: 'itc-lat-06-iz',
  titulo: 'Intensidades máximas admisibles de cables unipolares hasta 18/30 kV',
  fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Tablas 6 (enterrado), 12 (bajo tubo) y 13 (al aire)',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Enterrado/tubo: terna a 1 m, terreno 25 °C y 1,5 K·m/W. Tubo: resistividad del tubo 3,5 K·m/W, Ø interior ≥ 1,5 Ø terna. '
    + 'Aire: terna en contacto, 40 °C, protegida del sol.',
  datos: {
    enterrado: {
      25: fila(125, 96, 130, 100, 135, 105), 35: fila(145, 115, 155, 120, 160, 125), 50: fila(175, 135, 180, 140, 190, 145),
      70: fila(215, 165, 225, 170, 235, 180), 95: fila(255, 200, 265, 205, 280, 215), 120: fila(290, 225, 300, 235, 320, 245),
      150: fila(325, 255, 340, 260, 360, 275), 185: fila(370, 285, 380, 295, 405, 315), 240: fila(425, 335, 440, 345, 470, 365),
      300: fila(480, 375, 490, 390, 530, 410), 400: fila(540, 430, 560, 445, 600, 470),
    },
    tubo: {
      25: fila(115, 90, 120, 90, 125, 95), 35: fila(135, 105, 145, 110, 150, 115), 50: fila(160, 125, 170, 130, 180, 135),
      70: fila(200, 155, 205, 160, 220, 170), 95: fila(235, 185, 245, 190, 260, 200), 120: fila(270, 210, 280, 215, 295, 230),
      150: fila(305, 235, 315, 245, 330, 255), 185: fila(345, 270, 355, 280, 375, 290), 240: fila(400, 310, 415, 320, 440, 345),
      300: fila(450, 355, 460, 365, 500, 390), 400: fila(510, 405, 520, 415, 565, 450),
    },
    aire: {
      25: fila(140, 110, 155, 120, 160, 125), 35: fila(170, 130, 185, 145, 195, 150), 50: fila(205, 155, 220, 170, 230, 180),
      70: fila(255, 195, 275, 210, 295, 225), 95: fila(310, 240, 335, 255, 355, 275), 120: fila(355, 275, 385, 295, 410, 320),
      150: fila(405, 315, 435, 335, 465, 360), 185: fila(465, 360, 500, 385, 535, 415), 240: fila(550, 425, 590, 455, 630, 495),
      300: fila(630, 490, 680, 520, 725, 565), 400: fila(740, 570, 790, 610, 840, 660),
    },
  },
};

/** Tabla 7: temperatura del terreno (θs → θt → F). Fuera de tabla: F = √((θs − θt)/(θs − 25)). */
export const FACTOR_TEMP_TERRENO_MT: TablaNormativa<Record<number, Record<number, number>>> = {
  id: 'itc-lat-06-tabla7', titulo: 'Factor de corrección por temperatura del terreno distinta de 25 °C', fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Tabla 7', estado: 'confirmado', revision: REVISION,
  datos: {
    105: { 10: 1.09, 15: 1.06, 20: 1.03, 25: 1, 30: 0.97, 35: 0.94, 40: 0.9, 45: 0.87, 50: 0.83 },
    90: { 10: 1.11, 15: 1.07, 20: 1.04, 25: 1, 30: 0.96, 35: 0.92, 40: 0.88, 45: 0.83, 50: 0.78 },
    70: { 10: 1.15, 15: 1.11, 20: 1.05, 25: 1, 30: 0.94, 35: 0.88, 40: 0.82, 45: 0.75, 50: 0.67 },
    65: { 10: 1.17, 15: 1.12, 20: 1.06, 25: 1, 30: 0.94, 35: 0.87, 40: 0.79, 45: 0.71, 50: 0.61 },
  },
};

const RESIST = [0.8, 0.9, 1.0, 1.5, 2.0, 2.5, 3] as const;
const r = (...v: number[]) => Object.fromEntries(RESIST.map((k, i) => [k, v[i]!])) as Record<number, number>;
/** Tabla 8: resistividad térmica del terreno (sección → resistividad → F). */
export const FACTOR_RESISTIVIDAD_MT: TablaNormativa<Record<'enterrado' | 'tubo', Record<number, Record<number, number>>>> = {
  id: 'itc-lat-06-tabla8', titulo: 'Factor de corrección por resistividad térmica del terreno distinta de 1,5 K·m/W', fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Tabla 8', estado: 'confirmado', revision: REVISION,
  datos: {
    enterrado: {
      25: r(1.25, 1.2, 1.16, 1, 0.89, 0.81, 0.75), 35: r(1.25, 1.21, 1.16, 1, 0.89, 0.81, 0.75), 50: r(1.26, 1.21, 1.16, 1, 0.89, 0.81, 0.74),
      70: r(1.27, 1.22, 1.17, 1, 0.89, 0.81, 0.74), 95: r(1.28, 1.22, 1.18, 1, 0.89, 0.8, 0.74), 120: r(1.28, 1.22, 1.18, 1, 0.88, 0.8, 0.74),
      150: r(1.28, 1.23, 1.18, 1, 0.88, 0.8, 0.74), 185: r(1.29, 1.23, 1.18, 1, 0.88, 0.8, 0.74), 240: r(1.29, 1.23, 1.18, 1, 0.88, 0.8, 0.73),
      300: r(1.3, 1.24, 1.19, 1, 0.88, 0.8, 0.73), 400: r(1.3, 1.24, 1.19, 1, 0.88, 0.79, 0.73),
    },
    tubo: {
      25: r(1.12, 1.1, 1.08, 1, 0.93, 0.88, 0.83), 35: r(1.13, 1.11, 1.09, 1, 0.93, 0.88, 0.83), 50: r(1.13, 1.11, 1.09, 1, 0.93, 0.87, 0.83),
      70: r(1.13, 1.11, 1.09, 1, 0.93, 0.87, 0.82), 95: r(1.14, 1.12, 1.09, 1, 0.93, 0.87, 0.82), 120: r(1.14, 1.12, 1.1, 1, 0.93, 0.87, 0.82),
      150: r(1.14, 1.12, 1.1, 1, 0.93, 0.87, 0.82), 185: r(1.14, 1.12, 1.1, 1, 0.93, 0.87, 0.82), 240: r(1.15, 1.12, 1.1, 1, 0.92, 0.86, 0.81),
      300: r(1.15, 1.13, 1.1, 1, 0.92, 0.86, 0.81), 400: r(1.16, 1.13, 1.1, 1, 0.92, 0.86, 0.81),
    },
  },
};

/** Tabla 9: resistividad térmica orientativa del terreno (K·m/W). */
export const RESISTIVIDAD_TERMICA_TERRENO: TablaNormativa<{ valor: number; terreno: string }[]> = {
  id: 'itc-lat-06-tabla9', titulo: 'Resistividad térmica del terreno según naturaleza y humedad', fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Tabla 9', estado: 'confirmado', revision: REVISION,
  datos: [
    { valor: 0.4, terreno: 'Inundado' }, { valor: 0.5, terreno: 'Muy húmedo' }, { valor: 0.7, terreno: 'Húmedo' }, { valor: 0.85, terreno: 'Poco húmedo' },
    { valor: 1, terreno: 'Seco' }, { valor: 1.2, terreno: 'Arcilloso muy seco' }, { valor: 1.5, terreno: 'Arenoso muy seco' },
    { valor: 2, terreno: 'De piedra arenisca' }, { valor: 2.5, terreno: 'De piedra caliza' }, { valor: 3, terreno: 'De piedra granítica' },
  ],
};

/** Tabla 10: agrupamiento de ternas (separación m → nº ternas → F). null = no tabulado. */
export const FACTOR_AGRUPAMIENTO_MT: TablaNormativa<Record<'enterrado' | 'tubo', Record<number, Record<number, number>>>> = {
  id: 'itc-lat-06-tabla10', titulo: 'Factor de corrección por distancia entre ternos o cables tripolares', fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Tabla 10', estado: 'confirmado', revision: REVISION,
  datos: {
    enterrado: {
      0: { 2: 0.76, 3: 0.65, 4: 0.58, 5: 0.53, 6: 0.5, 7: 0.47, 8: 0.45, 9: 0.43, 10: 0.42 },
      0.2: { 2: 0.82, 3: 0.73, 4: 0.68, 5: 0.64, 6: 0.61, 7: 0.59, 8: 0.57, 9: 0.56, 10: 0.55 },
      0.4: { 2: 0.86, 3: 0.78, 4: 0.75, 5: 0.72, 6: 0.7, 7: 0.68, 8: 0.67, 9: 0.66, 10: 0.65 },
      0.6: { 2: 0.88, 3: 0.82, 4: 0.79, 5: 0.77, 6: 0.76, 7: 0.74, 8: 0.74, 9: 0.73 },
      0.8: { 2: 0.9, 3: 0.85, 4: 0.83, 5: 0.81, 6: 0.8, 7: 0.79 },
    },
    tubo: {
      0: { 2: 0.8, 3: 0.7, 4: 0.64, 5: 0.6, 6: 0.57, 7: 0.54, 8: 0.52, 9: 0.5, 10: 0.49 },
      0.2: { 2: 0.83, 3: 0.75, 4: 0.7, 5: 0.67, 6: 0.64, 7: 0.62, 8: 0.6, 9: 0.59, 10: 0.58 },
      0.4: { 2: 0.87, 3: 0.8, 4: 0.77, 5: 0.74, 6: 0.72, 7: 0.71, 8: 0.7, 9: 0.69, 10: 0.68 },
      0.6: { 2: 0.89, 3: 0.83, 4: 0.81, 5: 0.79, 6: 0.78, 7: 0.77, 8: 0.76, 9: 0.75 },
      0.8: { 2: 0.9, 3: 0.86, 4: 0.84, 5: 0.82, 6: 0.81 },
    },
  },
};

/** Tabla 11: profundidad (m → [enterrado ≤185, enterrado >185, tubo ≤185, tubo >185]). */
export const FACTOR_PROFUNDIDAD_MT: TablaNormativa<Record<number, [number, number, number, number]>> = {
  id: 'itc-lat-06-tabla11', titulo: 'Factor de corrección por profundidad distinta de 1 m', fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Tabla 11', estado: 'confirmado', revision: REVISION,
  datos: {
    0.5: [1.06, 1.09, 1.06, 1.08], 0.6: [1.04, 1.07, 1.04, 1.06], 0.8: [1.02, 1.03, 1.02, 1.03], 1: [1, 1, 1, 1],
    1.25: [0.98, 0.98, 0.98, 0.98], 1.5: [0.97, 0.96, 0.97, 0.96], 1.75: [0.96, 0.94, 0.96, 0.95], 2: [0.95, 0.93, 0.95, 0.94],
    2.5: [0.93, 0.91, 0.93, 0.92], 3: [0.92, 0.89, 0.92, 0.91],
  },
};

/** Tabla 14: temperatura del aire distinta de 40 °C (θs → θa → F). */
export const FACTOR_TEMP_AIRE_MT: TablaNormativa<Record<number, Record<number, number>>> = {
  id: 'itc-lat-06-tabla14', titulo: 'Factor de corrección por temperatura del aire distinta de 40 °C', fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Tabla 14', estado: 'confirmado', revision: REVISION,
  notas: 'En canales o galerías considerar una sobreelevación del aire del orden de 15 K (ap. 6.1.3.2.2). Expuesto al sol: se recomienda 0,9.',
  datos: {
    105: { 10: 1.21, 15: 1.18, 20: 1.14, 25: 1.11, 30: 1.07, 35: 1.04, 40: 1, 45: 0.96, 50: 0.92, 55: 0.88, 60: 0.83 },
    90: { 10: 1.27, 15: 1.23, 20: 1.18, 25: 1.14, 30: 1.1, 35: 1.05, 40: 1, 45: 0.95, 50: 0.89, 55: 0.84, 60: 0.78 },
    70: { 10: 1.41, 15: 1.35, 20: 1.29, 25: 1.23, 30: 1.16, 35: 1.08, 40: 1, 45: 0.91, 50: 0.82, 55: 0.71, 60: 0.58 },
    65: { 10: 1.48, 15: 1.41, 20: 1.34, 25: 1.27, 30: 1.18, 35: 1.1, 40: 1, 45: 0.89, 50: 0.78, 55: 0.63, 60: 0.45 },
  },
};

/** Tablas 25 y 26: densidad de corriente de cortocircuito (A/mm²) por duración (s). */
export const DENSIDAD_CC_MT: TablaNormativa<Record<Material, Record<'seco' | 'HEPR', { incremento: number; densidades: Record<number, number> }>>> = {
  id: 'itc-lat-06-tablas25-26', titulo: 'Densidad máxima admisible de corriente de cortocircuito', fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Ap. 6.2, Tablas 25 (Cu) y 26 (Al)', estado: 'confirmado', revision: REVISION,
  notas: '"seco" = XLPE, EPR (y HEPR de Uo/U > 18/30 kV), Δθ = 160 K. "HEPR" = HEPR de Uo/U ≤ 18/30 kV, Δθ = 145 K. '
    + 'I = K·S/√t, con K = valor a 1 s. Corrección por temperatura inicial con β = 235 (Cu) y 228 (Al).',
  datos: {
    Cu: {
      seco: { incremento: 160, densidades: { 0.1: 452, 0.2: 319, 0.3: 261, 0.5: 202, 0.6: 184, 1: 143, 1.5: 116, 2: 101, 2.5: 90, 3: 82 } },
      HEPR: { incremento: 145, densidades: { 0.1: 426, 0.2: 301, 0.3: 246, 0.5: 190, 0.6: 174, 1: 135, 1.5: 110, 2: 95, 2.5: 85, 3: 78 } },
    },
    Al: {
      seco: { incremento: 160, densidades: { 0.1: 298, 0.2: 211, 0.3: 172, 0.5: 133, 0.6: 122, 1: 94, 1.5: 77, 2: 66, 2.5: 59, 3: 54 } },
      HEPR: { incremento: 145, densidades: { 0.1: 281, 0.2: 199, 0.3: 162, 0.5: 126, 0.6: 115, 1: 89, 1.5: 73, 2: 63, 2.5: 56, 3: 51 } },
    },
  },
};

export const BETA_MATERIAL: TablaNormativa<Record<Material, number>> = {
  id: 'itc-lat-06-beta', titulo: 'Constante β para corrección por temperatura inicial', fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Ap. 6.2', estado: 'confirmado', revision: REVISION, datos: { Cu: 235, Al: 228 },
};

/** Pantallas: ITC-LAT 06 ap. 6.3 remite a UNE 211003 / UNE 21192; mínimo 1 000 A durante 1 s. */
export const PANTALLA_MT: TablaNormativa<{ minimoA1s: number; K: Record<Material, number>; beta: Record<Material, number>; thetaInicial: number; thetaFinal: number }> = {
  id: 'pantalla-adiabatica',
  titulo: 'Cortocircuito admisible en pantallas (método adiabático)',
  fuente: 'ITC-LAT 06 ap. 6.3 / UNE 21192 (IEC 60949)',
  apartado: 'Mínimo 1 000 A·1 s (ITC-LAT 06 6.3); K y β de IEC 60949 tabla 1',
  estado: 'confirmado',
  revision: { por: 'e-distribución KRZ001 (K Cu 226, Al 148) y DYZ10000 ed. 3 (pantalla Al 70 → 180 °C); proyecto tipo IT.0116 (Al: K 148, β 228 K)', fecha: '2026-12-03' },
  notas: 'K = 226 (Cu) / 148 (Al) A·s½/mm²; β = 234,5 (Cu, par IEC 60949 de K = 226) / 228 K (Al). Temperaturas 70 → 180 °C (proyectos tipo FYZ30000 y DYZ10000 de e-distribución). '
    + 'El método adiabático es conservador frente al no adiabático de la UNE 21192.',
  datos: { minimoA1s: 1000, K: { Cu: 226, Al: 148 }, beta: { Cu: 234.5, Al: 228 }, thetaInicial: 70, thetaFinal: 180 },
};

/**
 * Disposición de cables al aire agrupados (tablas 15 a 24). `filas`: nº de bandejas
 * (o 1 si la tabla no distingue bandejas) → nº de cables o ternos → factor.
 * En la tabla 20 la clave 4 representa «> 3».
 */
export interface TablaAgrupamientoAire {
  tabla: number;
  descripcion: string;
  bandejas: boolean;
  filas: Record<number, Record<number, number>>;
}

export const DISPOSICIONES_AIRE_MT = ['t15', 't16', 't17', 't18', 't19', 't20', 't21', 't22', 't23', 't24'] as const;
export type DisposicionAireMT = (typeof DISPOSICIONES_AIRE_MT)[number];

export const FACTOR_AGRUPAMIENTO_AIRE_MT: TablaNormativa<Record<DisposicionAireMT, TablaAgrupamientoAire>> = {
  id: 'itc-lat-06-tablas15-24', titulo: 'Factores de corrección para cables al aire agrupados', fuente: 'ITC-LAT 06 (RD 223/2008)',
  apartado: 'Ap. 6.1.3.2.3, tablas 15 a 24', estado: 'confirmado', revision: REVISION,
  notas: 'En las tablas 15 a 20 los ternos son tres cables juntos; en las 21 a 24, tres cables separados un diámetro. '
    + 'La tabla 16 recoge literalmente 0,73 y 0,69 para 9 ternos en 2 y 3 bandejas (valores anómalos frente a la fila de 6 bandejas, 0,86).',
  datos: {
    t15: { tabla: 15, bandejas: true, descripcion: 'Tripolares o ternos sobre bandejas continuas, separación = d',
      filas: { 1: { 1: 0.95, 2: 0.9, 3: 0.88, 6: 0.85, 9: 0.84 }, 2: { 1: 0.9, 2: 0.85, 3: 0.83, 6: 0.81, 9: 0.8 }, 3: { 1: 0.88, 2: 0.83, 3: 0.81, 6: 0.79, 9: 0.78 }, 6: { 1: 0.86, 2: 0.81, 3: 0.79, 6: 0.77, 9: 0.76 } } },
    t16: { tabla: 16, bandejas: true, descripcion: 'Tripolares o ternos sobre bandejas perforadas, separación = d',
      filas: { 1: { 1: 1, 2: 0.98, 3: 0.96, 6: 0.93, 9: 0.92 }, 2: { 1: 1, 2: 0.95, 3: 0.93, 6: 0.9, 9: 0.73 }, 3: { 1: 1, 2: 0.94, 3: 0.92, 6: 0.89, 9: 0.69 }, 6: { 1: 1, 2: 0.93, 3: 0.9, 6: 0.87, 9: 0.86 } } },
    t17: { tabla: 17, bandejas: false, descripcion: 'Tripolares o ternos sobre estructuras o pared, separación = d',
      filas: { 1: { 1: 1, 2: 0.93, 3: 0.9, 6: 0.87, 9: 0.86 } } },
    t18: { tabla: 18, bandejas: true, descripcion: 'Tripolares o ternos en contacto entre sí y con la pared, sobre bandejas',
      filas: { 1: { 2: 0.84, 3: 0.8, 6: 0.75, 9: 0.73 }, 2: { 2: 0.8, 3: 0.76, 6: 0.71, 9: 0.69 }, 3: { 2: 0.78, 3: 0.74, 6: 0.7, 9: 0.68 }, 6: { 2: 0.76, 3: 0.72, 6: 0.68, 9: 0.66 } } },
    t19: { tabla: 19, bandejas: false, descripcion: 'Tripolares o ternos en contacto entre sí, sobre estructura o pared',
      filas: { 1: { 1: 0.95, 2: 0.78, 3: 0.73, 6: 0.68, 9: 0.66 } } },
    t20: { tabla: 20, bandejas: true, descripcion: 'Tripolares o ternos con separación entre d/4 y d, sobre bandeja perforada',
      filas: { 1: { 1: 1, 2: 0.93, 3: 0.87, 4: 0.83 }, 2: { 1: 0.89, 2: 0.83, 3: 0.79, 4: 0.75 }, 3: { 1: 0.8, 2: 0.76, 3: 0.72, 4: 0.69 }, 4: { 1: 0.75, 2: 0.7, 3: 0.66, 4: 0.64 } } },
    t21: { tabla: 21, bandejas: true, descripcion: 'Unipolares sobre bandejas continuas, separación = d',
      filas: { 1: { 1: 0.92, 2: 0.89, 3: 0.88 }, 2: { 1: 0.87, 2: 0.84, 3: 0.83 }, 3: { 1: 0.84, 2: 0.82, 3: 0.81 }, 6: { 1: 0.82, 2: 0.8, 3: 0.79 } } },
    t22: { tabla: 22, bandejas: true, descripcion: 'Unipolares sobre bandejas perforadas, separación = d',
      filas: { 1: { 1: 1, 2: 0.97, 3: 0.96 }, 2: { 1: 0.97, 2: 0.94, 3: 0.93 }, 3: { 1: 0.96, 2: 0.93, 3: 0.92 }, 6: { 1: 0.94, 2: 0.91, 3: 0.9 } } },
    t23: { tabla: 23, bandejas: false, descripcion: 'Unipolares unos sobre otros en estructura o pared, separados de la pared ≥ 2 cm',
      filas: { 1: { 2: 0.91, 3: 0.89 } } },
    t24: { tabla: 24, bandejas: false, descripcion: 'Unipolares unos sobre otros en estructura o pared, en contacto con la pared',
      filas: { 1: { 2: 0.86, 3: 0.84 } } },
  },
};

/**
 * Busca el factor en una tabla de agrupamiento al aire. Valores no tabulados:
 * se toma la fila/columna inmediata superior (más desfavorable); por encima del máximo, el máximo.
 */
export function factorAgrupamientoAire(t: TablaAgrupamientoAire, ternos: number, bandejas: number):
  { factor: number; ternosTabla: number; bandejasTabla: number; extrapolado: boolean } {
  const clave = (claves: number[], x: number) => claves.find((k) => k >= x) ?? claves.at(-1)!;
  const filas = Object.keys(t.filas).map(Number).sort((a, b) => a - b);
  const b = t.bandejas ? clave(filas, bandejas) : 1;
  const cols = Object.keys(t.filas[b]!).map(Number).sort((a, c) => a - c);
  const n = clave(cols, ternos);
  return { factor: t.filas[b]![n]!, ternosTabla: n, bandejasTabla: b, extrapolado: ternos > cols.at(-1)! || (t.bandejas && bandejas > filas.at(-1)!) };
}

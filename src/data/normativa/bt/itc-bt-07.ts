import type { TablaNormativa } from '../esquema';
import type { Material } from '../../../core/comun/tipos';

/**
 * Redes subterráneas de distribución en BT — ITC-BT-07.
 *
 * Condiciones de referencia de las tablas: terna de cables unipolares
 * de aislamiento XLPE 0,6/1 kV directamente enterrados, temperatura del terreno
 * 25 °C, resistividad térmica del terreno 1 K·m/W, profundidad 0,70 m.
 */
export const IZ_ITC_BT_07_XLPE: TablaNormativa<Record<Material, Record<number, number>>> = {
  id: 'itc-bt-07-iz-xlpe',
  titulo: 'Iz cables XLPE 0,6/1 kV enterrados (terna de unipolares)',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tablas 4 (Al) y 5 (Cu)',
  estado: 'VERIFICAR',
  notas: 'Transcrito de memoria. Contrastar con la ITC-BT-07 y, en redes de Endesa, con su norma de LSBT. '
    + 'Las condiciones de referencia (1 K·m/W) deben confirmarse.',
  datos: {
    Cu: {
      6: 72, 10: 96, 16: 125, 25: 160, 35: 190, 50: 230, 70: 280, 95: 335, 120: 380,
      150: 425, 185: 480, 240: 550, 300: 620, 400: 705, 500: 790, 630: 885,
    },
    Al: {
      16: 97, 25: 125, 35: 150, 50: 180, 70: 220, 95: 260, 120: 295, 150: 330, 185: 375,
      240: 430, 300: 485, 400: 550, 500: 615, 630: 690,
    },
  },
};

export const ITC_BT_07_REFERENCIA = {
  temperaturaTerreno: 25,
  resistividadTermica: 1.0,
  profundidad: 0.7,
} as const;

export const FACTOR_RESISTIVIDAD_ITC_BT_07: TablaNormativa<Record<number, number>> = {
  id: 'itc-bt-07-resistividad',
  titulo: 'Factor de corrección por resistividad térmica del terreno',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tabla 7',
  estado: 'VERIFICAR',
  notas: 'Clave: resistividad térmica (K·m/W). Base 1 K·m/W.',
  datos: { 0.8: 1.09, 0.85: 1.06, 0.9: 1.04, 1.0: 1.0, 1.1: 0.96, 1.2: 0.93, 1.4: 0.87, 1.65: 0.81, 2.0: 0.75, 2.5: 0.68, 2.8: 0.66 },
};

export const FACTOR_PROFUNDIDAD_ITC_BT_07: TablaNormativa<Record<number, number>> = {
  id: 'itc-bt-07-profundidad',
  titulo: 'Factor de corrección por profundidad de instalación',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tabla 9',
  estado: 'VERIFICAR',
  notas: 'Clave: profundidad (m). Base 0,70 m.',
  datos: { 0.4: 1.03, 0.5: 1.02, 0.6: 1.01, 0.7: 1.0, 0.8: 0.99, 0.9: 0.98, 1.0: 0.97, 1.2: 0.95 },
};

/** Separación entre ternas (m); 0 = en contacto. Claves internas: nº de ternas. */
export const FACTOR_AGRUPAMIENTO_ITC_BT_07: TablaNormativa<Record<number, Record<number, number>>> = {
  id: 'itc-bt-07-agrupamiento',
  titulo: 'Factor de corrección por agrupamiento de ternas enterradas',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Tabla 8',
  estado: 'VERIFICAR',
  notas: 'Clave externa: separación entre ternas (m), 0 = en contacto. Clave interna: número de ternas.',
  datos: {
    0: { 1: 1, 2: 0.76, 3: 0.65, 4: 0.58, 5: 0.53, 6: 0.5, 8: 0.45, 10: 0.41 },
    0.07: { 1: 1, 2: 0.79, 3: 0.69, 4: 0.62, 5: 0.58, 6: 0.55, 8: 0.5, 10: 0.46 },
    0.1: { 1: 1, 2: 0.81, 3: 0.71, 4: 0.65, 5: 0.6, 6: 0.57, 8: 0.53, 10: 0.49 },
    0.15: { 1: 1, 2: 0.83, 3: 0.75, 4: 0.69, 5: 0.65, 6: 0.62, 8: 0.58, 10: 0.55 },
    0.2: { 1: 1, 2: 0.85, 3: 0.78, 4: 0.73, 5: 0.69, 6: 0.67, 8: 0.63, 10: 0.6 },
    0.25: { 1: 1, 2: 0.87, 3: 0.8, 4: 0.75, 5: 0.72, 6: 0.7, 8: 0.66, 10: 0.63 },
  },
};

export const FACTOR_BAJO_TUBO_ITC_BT_07: TablaNormativa<{ factor: number }> = {
  id: 'itc-bt-07-bajo-tubo',
  titulo: 'Factor de corrección para cables enterrados bajo tubo',
  fuente: 'ITC-BT-07 (RD 842/2002)',
  apartado: 'Ap. 3.1.3',
  estado: 'VERIFICAR',
  notas: 'Una terna por tubo, tubo de longitud superior a 15 m.',
  datos: { factor: 0.8 },
};

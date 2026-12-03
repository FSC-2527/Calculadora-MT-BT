import type { TablaNormativa } from '../esquema';
import type { Aislamiento, Material } from '../../../core/comun/tipos';

/** Secciones normalizadas de conductores (mm²). */
export const SECCIONES_NORMALIZADAS: TablaNormativa<readonly number[]> = {
  id: 'secciones-normalizadas',
  titulo: 'Secciones normalizadas de conductores',
  fuente: 'UNE-EN 60228',
  estado: 'confirmado',
  datos: [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630],
};

/**
 * Resistividad a 20 °C y coeficiente de temperatura de los metales conductores.
 * Útil cuando no se usa la tabla de resistencias de UNE-EN 60228.
 */
export const PROPIEDADES_MATERIAL: TablaNormativa<Record<Material, { rho20: number; alfa20: number }>> = {
  id: 'propiedades-material',
  titulo: 'Resistividad a 20 °C (Ω·mm²/m) y coeficiente de temperatura α20 (1/°C)',
  fuente: 'UNE-EN 60028 (Cu) / UNE-EN 60889 (Al)',
  estado: 'confirmado',
  notas: 'Cu recocido IACS: 1/58 Ω·mm²/m. Al: 1/35,38 Ω·mm²/m.',
  datos: {
    Cu: { rho20: 0.017241, alfa20: 0.00393 },
    Al: { rho20: 0.028264, alfa20: 0.00403 },
  },
};

export type ClaseConductor = 'clase2' | 'clase5';

/**
 * Resistencia máxima en corriente continua a 20 °C (Ω/km) de conductores
 * según UNE-EN 60228, tabla 2 (clase 2, rígido cableado) y tabla 3 (clase 5, flexible).
 * El aluminio sólo se fabrica en clase 2 en las secciones habituales.
 */
export const RESISTENCIA_60228: TablaNormativa<Record<Material, Partial<Record<ClaseConductor, Record<number, number>>>>> = {
  id: 'une-en-60228-resistencias',
  titulo: 'Resistencia máxima en c.c. a 20 °C de los conductores',
  fuente: 'UNE-EN 60228:2005',
  apartado: 'Tablas 2 y 3',
  estado: 'confirmado',
  notas: 'Conductores de cobre sin estañar. Los cables flexibles (clase 5) tienen algo más de resistencia.',
  datos: {
    Cu: {
      clase2: {
        1.5: 12.1, 2.5: 7.41, 4: 4.61, 6: 3.08, 10: 1.83, 16: 1.15, 25: 0.727, 35: 0.524,
        50: 0.387, 70: 0.268, 95: 0.193, 120: 0.153, 150: 0.124, 185: 0.0991, 240: 0.0754,
        300: 0.0601, 400: 0.047, 500: 0.0366, 630: 0.0283,
      },
      clase5: {
        1.5: 13.3, 2.5: 7.98, 4: 4.95, 6: 3.3, 10: 1.91, 16: 1.21, 25: 0.78, 35: 0.554,
        50: 0.386, 70: 0.272, 95: 0.206, 120: 0.161, 150: 0.129, 185: 0.106, 240: 0.0801,
        300: 0.0641, 400: 0.0486, 500: 0.0384, 630: 0.0287,
      },
    },
    Al: {
      clase2: {
        10: 3.08, 16: 1.91, 25: 1.2, 35: 0.868, 50: 0.641, 70: 0.443, 95: 0.32, 120: 0.253,
        150: 0.206, 185: 0.164, 240: 0.125, 300: 0.1, 400: 0.0778, 500: 0.0605, 630: 0.0469,
      },
    },
  },
};

/** Temperaturas máximas del conductor (°C): servicio permanente y en cortocircuito. */
export const TEMPERATURAS_AISLAMIENTO: TablaNormativa<Record<Aislamiento, { servicio: number; cortocircuito: number }>> = {
  id: 'temperaturas-aislamiento',
  titulo: 'Temperaturas máximas admisibles del conductor',
  fuente: 'UNE-HD 60364-5-52:2014',
  apartado: 'Tabla 52.1',
  estado: 'confirmado',
  notas: 'Cortocircuito: 160 °C PVC (≤300 mm²), 250 °C XLPE/EPR (UNE-HD 60364-4-43, tabla 43A).',
  datos: {
    PVC: { servicio: 70, cortocircuito: 160 },
    XLPE: { servicio: 90, cortocircuito: 250 },
  },
};

/**
 * Coeficiente k (A·s½/mm²) para la comprobación térmica en cortocircuito,
 * I²·t ≤ k²·S², conductores activos.
 */
export const COEFICIENTE_K: TablaNormativa<Record<Material, Record<Aislamiento, number>>> = {
  id: 'coeficiente-k-43A',
  titulo: 'Coeficiente k para conductores activos',
  fuente: 'UNE-HD 60364-4-43:2013',
  apartado: 'Tabla 43A',
  estado: 'confirmado',
  notas: 'PVC para secciones ≤ 300 mm² (para > 300 mm²: Cu 103, Al 68).',
  datos: {
    Cu: { PVC: 115, XLPE: 143 },
    Al: { PVC: 76, XLPE: 94 },
  },
};

/** Reactancia por defecto de cables BT (Ω/km) cuando no se dispone del dato del fabricante. */
export const REACTANCIA_BT_DEFECTO: TablaNormativa<{ ohmPorKm: number }> = {
  id: 'reactancia-bt-defecto',
  titulo: 'Reactancia por defecto de cables de BT',
  fuente: 'Guía Técnica de Aplicación del REBT, GUÍA-BT-Anexo 2 (ed. feb. 2026, rev. 2)',
  apartado: 'Cálculo de las caídas de tensión, tabla 1',
  estado: 'confirmado',
  revision: { por: 'GUÍA-BT-Anexo 2 (industria.gob.es)', fecha: '2026-12-03' },
  notas: '«En ausencia de datos se puede estimar el valor de la reactancia inductiva como 0,1 Ω/km». La guía admite despreciarla para S ≤ 120 mm². '
    + 'Referencia e-distribución (NRZ002 tabla 7, XZ1 Al en triángulo bajo tubo): 50 mm² 0,095; 95 mm² 0,089; 150 mm² 0,087; 240 mm² 0,085 Ω/km. Usar dato de fabricante si se dispone.',
  datos: { ohmPorKm: 0.1 },
};

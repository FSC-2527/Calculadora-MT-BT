import type { TablaNormativa } from '../esquema';
import type { Material } from '../../../core/comun/tipos';

export type TramoInstalacion =
  | 'distribucion'
  | 'LGA-concentrados'
  | 'LGA-parcial'
  | 'DI-concentrados'
  | 'DI-parcial'
  | 'DI-usuario-unico'
  | 'interior-vivienda'
  | 'interior-alumbrado'
  | 'interior-otros'
  | 'ct-propio-alumbrado'
  | 'ct-propio-otros';

export interface LimiteTramo {
  etiqueta: string;
  /** Caída de tensión máxima (% de la tensión nominal). */
  limitePct: number;
  referencia: string;
  /** Si el límite se refiere a la caída acumulada desde el origen de la instalación interior. */
  acumulado: boolean;
  /** Sección mínima (mm²) por material, si la norma la fija para el tramo. */
  seccionMinima?: Partial<Record<Material, number>>;
  verificar?: boolean;
  nota?: string;
}

export const LIMITES_CAIDA_TENSION: TablaNormativa<Record<TramoInstalacion, LimiteTramo>> = {
  id: 'limites-caida-tension-bt',
  titulo: 'Caídas de tensión máximas admisibles en BT',
  fuente: 'REBT (RD 842/2002)',
  apartado: 'ITC-BT-14, 15 y 19',
  estado: 'confirmado',
  notas: 'El tramo "distribución" no tiene límite en el REBT; se aplica el criterio de la compañía distribuidora.',
  datos: {
    distribucion: {
      etiqueta: 'Red de distribución (criterio Endesa)',
      limitePct: 5,
      referencia: 'e-distribución NRZ002 (Guía ed. 5.2, nov. 2025) ap. 6 — ITC-BT-06/07 no fijan límite',
      acumulado: false,
      seccionMinima: { Cu: 6, Al: 50 },
      nota: 'Líneas nuevas desde el CT: caída ≤ 5 % hasta cualquier CGP. Conexión a red existente: tensión en la CGP entre el 93 % y el 107 %. '
        + 'Secciones normalizadas de Al: 50, 95, 150 y 240 mm² (240/150 en líneas principales). Cu: mínimo de la ITC-BT-07 (6 mm²).',
    },
    'LGA-concentrados': {
      etiqueta: 'LGA — contadores totalmente concentrados',
      limitePct: 0.5,
      referencia: 'ITC-BT-14 ap. 3',
      acumulado: false,
      seccionMinima: { Cu: 10, Al: 16 },
    },
    'LGA-parcial': {
      etiqueta: 'LGA — centralizaciones parciales de contadores',
      limitePct: 1,
      referencia: 'ITC-BT-14 ap. 3',
      acumulado: false,
      seccionMinima: { Cu: 10, Al: 16 },
    },
    'DI-concentrados': {
      etiqueta: 'DI — contadores totalmente concentrados',
      limitePct: 1,
      referencia: 'ITC-BT-15 ap. 3',
      acumulado: false,
      seccionMinima: { Cu: 6, Al: 6 },
      nota: 'Sección mínima 6 mm² para conductores polares, neutro y protección.',
    },
    'DI-parcial': {
      etiqueta: 'DI — centralizaciones parciales de contadores',
      limitePct: 0.5,
      referencia: 'ITC-BT-15 ap. 3',
      acumulado: false,
      seccionMinima: { Cu: 6, Al: 6 },
    },
    'DI-usuario-unico': {
      etiqueta: 'DI — suministro a un único usuario sin LGA',
      limitePct: 1.5,
      referencia: 'ITC-BT-15 ap. 3',
      acumulado: false,
      seccionMinima: { Cu: 6, Al: 6 },
    },
    'interior-vivienda': {
      etiqueta: 'Instalación interior de vivienda (cualquier circuito)',
      limitePct: 3,
      referencia: 'ITC-BT-19 ap. 2.2.2',
      acumulado: true,
      seccionMinima: { Cu: 1.5 },
    },
    'interior-alumbrado': {
      etiqueta: 'Instalación interior (no vivienda) — alumbrado',
      limitePct: 3,
      referencia: 'ITC-BT-19 ap. 2.2.2',
      acumulado: true,
      seccionMinima: { Cu: 1.5 },
    },
    'interior-otros': {
      etiqueta: 'Instalación interior (no vivienda) — demás usos',
      limitePct: 5,
      referencia: 'ITC-BT-19 ap. 2.2.2',
      acumulado: true,
      seccionMinima: { Cu: 1.5 },
    },
    'ct-propio-alumbrado': {
      etiqueta: 'Alimentación desde CT propio — alumbrado',
      limitePct: 4.5,
      referencia: 'ITC-BT-19 ap. 2.2.2',
      acumulado: true,
    },
    'ct-propio-otros': {
      etiqueta: 'Alimentación desde CT propio — demás usos',
      limitePct: 6.5,
      referencia: 'ITC-BT-19 ap. 2.2.2',
      acumulado: true,
    },
  },
};

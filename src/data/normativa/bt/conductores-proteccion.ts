import type { TablaNormativa } from '../esquema';
import type { Aislamiento, Material } from '../../../core/comun/tipos';

const REV18 = { por: 'Transcripción del texto de la ITC-BT-18 (copia PLC Madrid)', fecha: '2026-12-03' };

/** Tabla 2 ITC-BT-18 (= tabla 2 ITC-BT-19): sección mínima del conductor de protección. */
export const SECCION_PE: TablaNormativa<{ tramos: { hasta: number; regla: 'S' | '16' | 'S/2' }[]; minimoSeparadoProtegido: number; minimoSeparadoSinProteccion: number }> = {
  id: 'itc-bt-18-tabla2',
  titulo: 'Relación entre las secciones de los conductores de protección y de fase',
  fuente: 'ITC-BT-18 (RD 842/2002)',
  apartado: 'Ap. 3.4, Tabla 2 (también ITC-BT-19 ap. 2.3)',
  estado: 'confirmado',
  revision: REV18,
  notas: 'Válida si PE y fases son del mismo material; si no, conductividad equivalente. Valores no normalizados → sección normalizada superior. '
    + 'PE que no forma parte de la canalización: Cu ≥ 2,5 mm² con protección mecánica, ≥ 4 mm² sin ella. PE común a varios circuitos: según la mayor sección de fase.',
  datos: {
    tramos: [{ hasta: 16, regla: 'S' }, { hasta: 35, regla: '16' }, { hasta: Infinity, regla: 'S/2' }],
    minimoSeparadoProtegido: 2.5,
    minimoSeparadoSinProteccion: 4,
  },
};

/** Tabla 1 ITC-BT-18: secciones mínimas convencionales de los conductores de tierra (mm²). */
export const CONDUCTOR_TIERRA: TablaNormativa<{
  protegidoCorrosionSinProteccionMecanica: { Cu: number; aceroGalvanizado: number };
  sinProteccionCorrosion: { Cu: number; hierro: number };
}> = {
  id: 'itc-bt-18-tabla1',
  titulo: 'Secciones mínimas convencionales de los conductores de tierra',
  fuente: 'ITC-BT-18 (RD 842/2002)',
  apartado: 'Ap. 3.2, Tabla 1',
  estado: 'confirmado',
  revision: REV18,
  notas: 'Protegido mecánicamente y contra la corrosión: según ap. 3.4 (como conductor de protección).',
  datos: {
    protegidoCorrosionSinProteccionMecanica: { Cu: 16, aceroGalvanizado: 16 },
    sinProteccionCorrosion: { Cu: 25, hierro: 50 },
  },
};

export const EQUIPOTENCIAL: TablaNormativa<{ fraccionPE: number; minimo: number; minimoCu: number }> = {
  id: 'itc-bt-18-equipotencial',
  titulo: 'Sección del conductor principal de equipotencialidad',
  fuente: 'ITC-BT-18 (RD 842/2002)',
  apartado: 'Ap. 8',
  estado: 'confirmado',
  revision: REV18,
  notas: 'No inferior a la mitad del PE de mayor sección, con un mínimo de 6 mm²; el texto admite reducirla a 2,5 mm² si es de cobre.',
  datos: { fraccionPE: 0.5, minimo: 6, minimoCu: 2.5 },
};

/**
 * Coeficiente k del conductor de protección para el cálculo adiabático S = √(I²t)/k
 * (UNE-HD 60364-5-54, ap. 543.1.2, tablas A.54.2 y A.54.3).
 */
export const K_CONDUCTOR_PROTECCION: TablaNormativa<Record<'separado' | 'enCable', Record<Material, Record<Aislamiento, number>>>> = {
  id: 'une-hd-60364-5-54-k',
  titulo: 'Coeficiente k de conductores de protección',
  fuente: 'UNE-HD 60364-5-54:2015',
  apartado: 'Tablas A.54.2 (aislado, no incorporado) y A.54.3 (conductor de un cable multiconductor)',
  estado: 'confirmado',
  revision: { por: 'GUÍA-BT-18 (ed. oct. 2005, rev. 1) ap. 3.4, que reproduce las tablas de la UNE 20460-5-54 (industria.gob.es)', fecha: '2026-12-03' },
  notas: 'No incorporado al cable: temperatura inicial 30 °C, final 160 °C (PVC) / 250 °C (XLPE/EPR). '
    + 'En cable multiconductor: inicial 70 °C (PVC) / 90 °C (XLPE/EPR), mismas finales. Caucho butilo (no usado aquí): 166/110 y 134/89.',
  datos: {
    separado: { Cu: { PVC: 143, XLPE: 176 }, Al: { PVC: 95, XLPE: 116 } },
    enCable: { Cu: { PVC: 115, XLPE: 143 }, Al: { PVC: 76, XLPE: 94 } },
  },
};

const REV14 = { por: 'Transcripción del texto de la ITC-BT-14 (copia PLC Madrid)', fecha: '2026-12-03' };

/** Tabla 1 ITC-BT-14: sección del neutro y diámetro del tubo de la LGA. */
export const NEUTRO_LGA: TablaNormativa<{ filas: { fase: number; material?: Material; neutro: number; tubo: number }[] }> = {
  id: 'itc-bt-14-tabla1',
  titulo: 'Sección del neutro y diámetro exterior de tubos de la LGA',
  fuente: 'ITC-BT-14 (RD 842/2002)',
  apartado: 'Ap. 3, Tabla 1',
  estado: 'confirmado',
  revision: REV14,
  notas: 'Neutro ≈ 50 % de la fase y no inferior a la tabla. Sección mínima de fase 10 mm² Cu o 16 mm² Al.',
  datos: {
    filas: [
      { fase: 10, material: 'Cu', neutro: 10, tubo: 75 }, { fase: 16, material: 'Cu', neutro: 10, tubo: 75 },
      { fase: 16, material: 'Al', neutro: 16, tubo: 75 }, { fase: 25, neutro: 16, tubo: 110 }, { fase: 35, neutro: 16, tubo: 110 },
      { fase: 50, neutro: 25, tubo: 125 }, { fase: 70, neutro: 35, tubo: 140 }, { fase: 95, neutro: 50, tubo: 140 },
      { fase: 120, neutro: 70, tubo: 160 }, { fase: 150, neutro: 70, tubo: 160 }, { fase: 185, neutro: 95, tubo: 180 },
      { fase: 240, neutro: 120, tubo: 200 },
    ],
  },
};

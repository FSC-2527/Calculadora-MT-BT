import type { TablaNormativa } from '../esquema';

const REVISION = { por: 'Transcripción del texto consolidado del RD 337/2014, ITC-RAT 13 (boe.es, BOE-A-2014-6084), fórmulas (1)-(3) leídas de las imágenes oficiales', fecha: '2026-12-03' };

/** Tabla 1: tensión de contacto aplicada admisible Uca (V) según duración de la falta tF (s). > 10 s → 50 V. */
export const UCA_ITC_RAT_13: TablaNormativa<{ tabla: Record<number, number>; masDe10s: number; tiempoMinimo: number }> = {
  id: 'itc-rat-13-tabla1',
  titulo: 'Tensión de contacto aplicada admisible Uca',
  fuente: 'ITC-RAT 13 (RD 337/2014)',
  apartado: 'Ap. 1.1, Tabla 1',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Upa = 10·Uca. Salvo casos justificados no se consideran tiempos < 0,1 s. Con reenganche rápido (≤ 0,5 s) se suman los tiempos. '
    + 'Valores intermedios: la tabla son puntos de la figura 1; se interpola linealmente (VERIFICAR la lectura de la curva si el tiempo no es tabulado).',
  datos: { tabla: { 0.05: 735, 0.1: 633, 0.2: 528, 0.3: 420, 0.4: 310, 0.5: 204, 1: 107, 2: 90, 5: 81, 10: 80 }, masDe10s: 50, tiempoMinimo: 0.1 },
};

export const PARAMETROS_ITC_RAT_13: TablaNormativa<{ ZB: number; Ra1Calzado: number; factorPie: number }> = {
  id: 'itc-rat-13-parametros',
  titulo: 'Parámetros para las tensiones admisibles de paso y contacto',
  fuente: 'ITC-RAT 13 (RD 337/2014)',
  apartado: 'Ap. 1.1, fórmulas (1) a (3)',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Uc = Uca·[1 + (Ra1/2 + 1,5·ρs)/1000] ; Up = 10·Uca·[1 + (2·Ra1 + 6·ρs)/1000] ; Cs = 1 − 0,106·(1 − ρ/ρ*)/(2hs + 0,106). '
    + 'Ra1 = 2 000 Ω (calzado), nula si se puede ir descalzo. Ra2 = 3·ρs.',
  datos: { ZB: 1000, Ra1Calzado: 2000, factorPie: 3 },
};

/** Tabla 3: resistencia de electrodos. */
export const ELECTRODOS_ITC_RAT_13: TablaNormativa<{ placaProfunda: number; placaSuperficial: number; pica: number; conductor: number }> = {
  id: 'itc-rat-13-tabla3', titulo: 'Resistencia de tierra de electrodos', fuente: 'ITC-RAT 13 (RD 337/2014)', apartado: 'Ap. 4.2, Tabla 3',
  estado: 'confirmado', revision: REVISION,
  notas: 'Placa profunda 0,8ρ/P; placa superficial 1,6ρ/P; pica ρ/L; conductor horizontal 2ρ/L; malla ρ/(4r) + ρ/L.',
  datos: { placaProfunda: 0.8, placaSuperficial: 1.6, pica: 1, conductor: 2 },
};

/** Ap. 3.1: densidad máxima en líneas de tierra (A/mm², 1 s, ~200 °C) y secciones mínimas. */
export const LINEAS_TIERRA_RAT: TablaNormativa<{ densidad: Record<'Cu' | 'Al' | 'acero', number>; minimo: Record<'Cu' | 'Al' | 'acero', number> }> = {
  id: 'itc-rat-13-lineas-tierra', titulo: 'Densidad de corriente y sección mínima de las líneas de tierra', fuente: 'ITC-RAT 13 (RD 337/2014)', apartado: 'Ap. 3.1',
  estado: 'confirmado', revision: REVISION,
  notas: 'Tiempo mínimo 1 s. Admitiendo 300 °C sin riesgo de incendio, secciones /1,2 respetando los mínimos.',
  datos: { densidad: { Cu: 160, Al: 100, acero: 60 }, minimo: { Cu: 25, Al: 35, acero: 50 } },
};

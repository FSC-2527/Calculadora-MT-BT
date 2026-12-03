import type { TablaNormativa } from '../esquema';
import type { Aislamiento } from '../../../core/comun/tipos';

/** Factor de corrección por temperatura ambiente del aire (base 30 °C). */
export const FACTOR_TEMPERATURA_AIRE: TablaNormativa<Record<Aislamiento, Record<number, number>>> = {
  id: 'une-hd-60364-5-52-B52.14',
  titulo: 'Factor de corrección por temperatura del aire (base 30 °C)',
  fuente: 'UNE-HD 60364-5-52:2014',
  apartado: 'Tabla B.52.14',
  estado: 'confirmado',
  notas: 'Para temperaturas intermedias se interpola linealmente.',
  datos: {
    PVC: { 10: 1.22, 15: 1.17, 20: 1.12, 25: 1.06, 30: 1.0, 35: 0.94, 40: 0.87, 45: 0.79, 50: 0.71, 55: 0.61, 60: 0.5 },
    XLPE: { 10: 1.15, 15: 1.12, 20: 1.08, 25: 1.04, 30: 1.0, 35: 0.96, 40: 0.91, 45: 0.87, 50: 0.82, 55: 0.76, 60: 0.71, 65: 0.65, 70: 0.58, 75: 0.5, 80: 0.41 },
  },
};

export type DisposicionAgrupamiento =
  | 'empotrados-o-en-haz'
  | 'capa-pared'
  | 'capa-techo'
  | 'bandeja-perforada'
  | 'bandeja-escalera';

/**
 * Factores de reducción por agrupamiento de varios circuitos o cables
 * multiconductores (tabla B.52.17). Índice 0 → 1 circuito, índice 8 → 9 circuitos.
 * Para más de 9 circuitos en capa única no hay reducción adicional.
 * La disposición "en haz" incluye valores hasta 20 circuitos.
 */
export const FACTOR_AGRUPAMIENTO_AIRE: TablaNormativa<{
  etiquetas: Record<DisposicionAgrupamiento, string>;
  factores: Record<DisposicionAgrupamiento, Record<number, number>>;
}> = {
  id: 'une-hd-60364-5-52-B52.17',
  titulo: 'Factores de reducción por agrupamiento',
  fuente: 'UNE-HD 60364-5-52:2014',
  apartado: 'Tabla B.52.17',
  estado: 'confirmado',
  notas: 'Aplicable a métodos A a F. Cables de la misma sección y cargados de forma similar.',
  datos: {
    etiquetas: {
      'empotrados-o-en-haz': 'En haz, empotrados o en conducto (ref. 1)',
      'capa-pared': 'Capa única sobre pared, suelo o bandeja no perforada (ref. 2)',
      'capa-techo': 'Capa única fijada bajo techo (ref. 3)',
      'bandeja-perforada': 'Capa única en bandeja perforada (ref. 4)',
      'bandeja-escalera': 'Capa única en bandeja de escalera o abrazaderas (ref. 5)',
    },
    factores: {
      'empotrados-o-en-haz': { 1: 1, 2: 0.8, 3: 0.7, 4: 0.65, 5: 0.6, 6: 0.57, 7: 0.54, 8: 0.52, 9: 0.5, 12: 0.45, 16: 0.41, 20: 0.38 },
      'capa-pared': { 1: 1, 2: 0.85, 3: 0.79, 4: 0.75, 5: 0.73, 6: 0.72, 7: 0.72, 8: 0.71, 9: 0.7 },
      'capa-techo': { 1: 0.95, 2: 0.81, 3: 0.72, 4: 0.68, 5: 0.66, 6: 0.64, 7: 0.63, 8: 0.62, 9: 0.61 },
      'bandeja-perforada': { 1: 1, 2: 0.88, 3: 0.82, 4: 0.77, 5: 0.75, 6: 0.73, 7: 0.73, 8: 0.72, 9: 0.72 },
      'bandeja-escalera': { 1: 1, 2: 0.87, 3: 0.82, 4: 0.8, 5: 0.8, 6: 0.79, 7: 0.79, 8: 0.78, 9: 0.78 },
    },
  },
};

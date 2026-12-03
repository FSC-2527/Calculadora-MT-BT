import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, positivo } from '../../comun/validacion';
import { CONDUCTOR_TIERRA } from '../../../data/normativa/bt/conductores-proteccion';
import { FORMULAS_ELECTRODOS, RESISTIVIDAD_ORIENTATIVA, SEPARACION_TIERRAS_CT, TENSION_CONTACTO_LIMITE } from '../../../data/normativa/bt/puesta-tierra';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO BT-9 — Puesta a tierra BT (ITC-BT-18, tabla 5) y comprobación en TT (ITC-BT-24).
 *
 * Placa: R = 0,8·ρ/P ; pica: R = ρ/L ; conductor horizontal: R = 2·ρ/L
 * Electrodos en paralelo (suficientemente separados): 1/R = Σ 1/Ri
 * TT con diferencial: R·IΔn ≤ UL (24 V locales conductores, 50 V resto)
 * Separación con la tierra del CT: D = ρ·Id/(2π·U)
 */

export const TIPOS_ELECTRODO = ['pica', 'conductor', 'placa'] as const;
export const ETIQUETAS_ELECTRODO: Record<(typeof TIPOS_ELECTRODO)[number], string> = {
  pica: 'Pica vertical (L = longitud)',
  conductor: 'Conductor horizontal enterrado (L = longitud)',
  placa: 'Placa enterrada (P = perímetro)',
};

export const esquemaPuestaTierra = z.object({
  resistividad: positivo('Resistividad del terreno ρ'),
  electrodos: z.array(z.object({
    tipo: z.enum(TIPOS_ELECTRODO),
    dimension: positivo('Longitud / perímetro'),
    cantidad: z.number().int({ error: 'Cantidad: debe ser entera' }).min(1, { error: 'Cantidad mínima 1' }).default(1),
  })).min(1, { error: 'Añada al menos un electrodo' }),
  /** Sensibilidad del diferencial (A). */
  IDn: positivo('Sensibilidad del diferencial').optional(),
  emplazamiento: z.enum(['general', 'conductor']).default('general'),
  /** Separación respecto al CT (opcional). */
  IdCT: positivo('Intensidad de defecto a tierra en AT').optional(),
  despejeCT: z.enum(['hasta5s', 'mas5s']).default('hasta5s'),
});

export type EntradaPuestaTierra = z.input<typeof esquemaPuestaTierra>;
export interface SalidaPuestaTierra {
  R: number;
  Rmax?: number;
  separacionCT?: number;
}

export function calcularPuestaTierra(entrada: EntradaPuestaTierra): Resultado<SalidaPuestaTierra> {
  const d = exigir(esquemaPuestaTierra, entrada);
  const t = new Traza();
  const rho = d.resistividad;
  const refF = referenciaDe(FORMULAS_ELECTRODOS);
  t.usarTabla(FORMULAS_ELECTRODOS);

  const rango = RESISTIVIDAD_ORIENTATIVA.datos;
  if (rho < Math.min(...rango.map((r) => r.min)) || rho > Math.max(...rango.map((r) => r.max))) {
    t.aviso('advertencia', 'La resistividad está fuera de los valores orientativos de la tabla 3 de la ITC-BT-18.', referenciaDe(RESISTIVIDAD_ORIENTATIVA));
  }

  let G = 0;
  let nTotal = 0;
  d.electrodos.forEach((e, i) => {
    const sim = d.electrodos.length > 1 ? `R_{${i + 1}}` : 'R_1';
    let R: number;
    if (e.tipo === 'pica') {
      R = t.paso({ id: `R${i + 1}`, titulo: `Pica de ${formatear(e.dimension)} m`, simbolo: sim, formula: '\\rho/L', sustitucion: `${tex(rho)}/${tex(e.dimension)}`, valor: rho / e.dimension, unidad: 'Ω', referencia: refF });
    } else if (e.tipo === 'conductor') {
      R = t.paso({ id: `R${i + 1}`, titulo: `Conductor enterrado de ${formatear(e.dimension)} m`, simbolo: sim, formula: '2\\cdot\\rho/L', sustitucion: `2\\cdot ${tex(rho)}/${tex(e.dimension)}`, valor: 2 * rho / e.dimension, unidad: 'Ω', referencia: refF });
    } else {
      R = t.paso({ id: `R${i + 1}`, titulo: `Placa de ${formatear(e.dimension)} m de perímetro`, simbolo: sim, formula: '0{,}8\\cdot\\rho/P', sustitucion: `0{,}8\\cdot ${tex(rho)}/${tex(e.dimension)}`, valor: 0.8 * rho / e.dimension, unidad: 'Ω', referencia: refF });
    }
    G += e.cantidad / R;
    nTotal += e.cantidad;
  });

  const R = nTotal > 1
    ? t.paso({ id: 'R', titulo: 'Resistencia de tierra del conjunto (electrodos en paralelo)', simbolo: 'R_T', formula: '1/\\sum (n_i/R_i)', valor: 1 / G, unidad: 'Ω', referencia: refF })
    : 1 / G;
  if (nTotal > 1) {
    t.aviso('advertencia', 'La asociación en paralelo supone electrodos sin influencia mutua (separación entre picas ≥ 2 veces su longitud). Con menor separación la resistencia real es mayor.');
  }
  t.aviso('info', 'Las fórmulas de la tabla 5 son estimativas; la ITC-BT-18 exige medir la resistencia de tierra una vez ejecutada.', 'ITC-BT-18 ap. 9 y 12');

  let Rmax: number | undefined;
  if (d.IDn !== undefined) {
    t.usarTabla(TENSION_CONTACTO_LIMITE);
    const UL = d.emplazamiento === 'conductor' ? TENSION_CONTACTO_LIMITE.datos.conductor : TENSION_CONTACTO_LIMITE.datos.general;
    Rmax = t.paso({ id: 'Rmax', titulo: 'Resistencia máxima admisible (TT con diferencial)', simbolo: 'R_{max}', formula: 'U_L/I_{\\Delta n}',
      sustitucion: `${UL}/${tex(d.IDn)}`, valor: UL / d.IDn, unidad: 'Ω', referencia: 'ITC-BT-24 ap. 4.1.2 / ITC-BT-18 ap. 9' });
    t.comprobar({ id: 'TT', descripcion: 'Tensión de contacto limitada a UL', expresion: 'R_T\\cdot I_{\\Delta n} \\le U_L',
      valor: R * d.IDn, operador: '<=', limite: UL, unidad: 'V', referencia: 'ITC-BT-24 ap. 4.1.2' });
  }

  let separacionCT: number | undefined;
  if (d.IdCT !== undefined) {
    t.usarTabla(SEPARACION_TIERRAS_CT);
    const S = SEPARACION_TIERRAS_CT.datos;
    const U = d.despejeCT === 'hasta5s' ? S.U_TT_hasta5s : S.U_TT_mas5s;
    const D = t.paso({ id: 'D', titulo: 'Separación mínima a la tierra del CT', simbolo: 'D', formula: '\\rho\\cdot I_d/(2\\pi\\cdot U)',
      sustitucion: `${tex(rho)}\\cdot ${tex(d.IdCT)}/(2\\pi\\cdot ${U})`, valor: (rho * d.IdCT) / (2 * Math.PI * U), unidad: 'm', referencia: referenciaDe(SEPARACION_TIERRAS_CT) });
    separacionCT = rho < S.limiteResistividad ? Math.max(D, S.distanciaMinimaBajaResistividad) : D;
    if (rho < S.limiteResistividad) t.aviso('info', `Con ρ < ${S.limiteResistividad} Ω·m basta una separación de ${S.distanciaMinimaBajaResistividad} m.`, referenciaDe(SEPARACION_TIERRAS_CT));
  }

  t.usarTabla(CONDUCTOR_TIERRA);
  const c = CONDUCTOR_TIERRA.datos;
  t.aviso('info', `Conductor de tierra: mín. ${c.protegidoCorrosionSinProteccionMecanica.Cu} mm² Cu si está protegido contra la corrosión; ${c.sinProteccionCorrosion.Cu} mm² Cu / ${c.sinProteccionCorrosion.hierro} mm² hierro si no lo está.`, referenciaDe(CONDUCTOR_TIERRA));

  return t.resultado({ R, ...(Rmax !== undefined ? { Rmax } : {}), ...(separacionCT !== undefined ? { separacionCT } : {}) });
}

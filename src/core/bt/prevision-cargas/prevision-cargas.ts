import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex, texMiles } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, factorPotencia, noNegativo, positivo } from '../../comun/validacion';
import { PREVISION_CARGAS, SIMULTANEIDAD_VE, SIMULTANEIDAD_VIVIENDAS } from '../../../data/normativa/bt/itc-bt-10';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO BT-7 — Previsión de cargas de un edificio (ITC-BT-10).
 *
 * P = P_viv + P_sg + P_loc + P_gar + P_VE
 *   P_viv = (ΣPi/n)·coef(n)          (tabla 1; n > 21: 15,3 + (n−21)·0,5; tarifa nocturna: coef = n)
 *   P_loc = Σ max(100 W/m²·S; 3 450 W)
 *   P_gar = Σ max(10 ó 20 W/m²·S; 3 450 W)
 *   P_VE  = 3 680 W · 0,1·plazas · fs   (ITC-BT-10 ap. 3.4 e ITC-BT-52)
 */

const entero = (campo: string) => z.number({ error: `${campo}: debe ser un número` }).int({ error: `${campo} debe ser entero` }).min(0, { error: `${campo} no puede ser negativo` });

export const esquemaPrevisionCargas = z.object({
  viviendas: z.array(z.object({
    cantidad: entero('Nº de viviendas'),
    potencia: positivo('Potencia por vivienda'),
  })).default([]),
  tarifaNocturna: z.boolean().default(false),
  serviciosGenerales: noNegativo('Servicios generales').default(0),
  locales: z.array(z.object({ superficie: positivo('Superficie del local'), ratio: positivo('Ratio W/m²').default(100) })).default([]),
  garajes: z.array(z.object({ superficie: positivo('Superficie del garaje'), ventilacion: z.enum(['natural', 'forzada']).default('natural') })).default([]),
  plazasVE: entero('Plazas de aparcamiento').default(0),
  conSPL: z.boolean().default(false),
  U: positivo('Tensión').default(400),
  cosPhi: factorPotencia().default(1),
}).refine((d) => d.viviendas.some((v) => v.cantidad > 0) || d.serviciosGenerales > 0 || d.locales.length > 0 || d.garajes.length > 0 || d.plazasVE > 0,
  { error: 'Introduzca al menos una carga', path: ['_'] });

export type EntradaPrevisionCargas = z.input<typeof esquemaPrevisionCargas>;
export interface SalidaPrevisionCargas {
  nViviendas: number;
  coeficiente: number;
  Pviviendas: number;
  PserviciosGenerales: number;
  Plocales: number;
  Pgarajes: number;
  PVE: number;
  Ptotal: number;
  I: number;
}

/** Coeficiente de simultaneidad de la tabla 1 de la ITC-BT-10. */
export function coeficienteSimultaneidad(n: number, tarifaNocturna = false): number {
  if (n <= 0) return 0;
  if (tarifaNocturna) return n;
  const { tabla, base21, incremento } = SIMULTANEIDAD_VIVIENDAS.datos;
  return n <= 21 ? tabla[n]! : base21 + (n - 21) * incremento;
}

export function calcularPrevisionCargas(entrada: EntradaPrevisionCargas): Resultado<SalidaPrevisionCargas> {
  const d = exigir(esquemaPrevisionCargas, entrada);
  const t = new Traza();
  const C = PREVISION_CARGAS.datos;
  const ref = 'ITC-BT-10';
  t.usarTabla(PREVISION_CARGAS);

  // Viviendas
  const grupos = d.viviendas.filter((v) => v.cantidad > 0);
  const n = grupos.reduce((s, v) => s + v.cantidad, 0);
  let coef = 0;
  let Pviv = 0;
  if (n > 0) {
    t.usarTabla(SIMULTANEIDAD_VIVIENDAS);
    for (const g of grupos) {
      t.comprobar({ id: `minViv${formatear(g.potencia)}`, descripcion: 'Potencia por vivienda no inferior a la de electrificación básica',
        expresion: `P_{viv} \\ge ${texMiles(C.viviendaBasica)}`, valor: g.potencia, operador: '>=', limite: C.viviendaBasica, unidad: 'W',
        referencia: 'ITC-BT-10 ap. 2.2' });
    }
    const suma = grupos.reduce((s, v) => s + v.cantidad * v.potencia, 0);
    const media = t.paso({ id: 'Pmedia', titulo: 'Potencia media por vivienda', simbolo: '\\bar P', formula: '\\sum n_i P_i / n',
      sustitucion: `${texMiles(suma)}/${n}`, valor: suma / n, unidad: 'W', referencia: 'ITC-BT-10 ap. 3.1' });
    coef = t.paso({ id: 'coef', titulo: 'Coeficiente de simultaneidad', simbolo: 'C_s',
      formula: d.tarifaNocturna ? 'n \\;(\\text{tarifa nocturna})' : n <= 21 ? '\\text{tabla 1}' : '15{,}3+(n-21)\\cdot 0{,}5',
      sustitucion: d.tarifaNocturna ? `${n}` : n <= 21 ? `n = ${n}` : `15{,}3+(${n}-21)\\cdot 0{,}5`,
      valor: coeficienteSimultaneidad(n, d.tarifaNocturna), unidad: '', referencia: referenciaDe(SIMULTANEIDAD_VIVIENDAS) });
    Pviv = t.paso({ id: 'Pviv', titulo: 'Carga del conjunto de viviendas', simbolo: 'P_1', formula: '\\bar P\\cdot C_s',
      sustitucion: `${texMiles(media)}\\cdot ${tex(coef)}`, valor: media * coef, unidad: 'W', referencia: 'ITC-BT-10 ap. 3.1' });
  }

  const Psg = d.serviciosGenerales;
  if (Psg > 0) {
    t.paso({ id: 'Psg', titulo: 'Servicios generales (simultaneidad 1)', simbolo: 'P_2', formula: '\\sum P_i', valor: Psg, unidad: 'W', referencia: 'ITC-BT-10 ap. 3.2' });
  }

  let Ploc = 0;
  d.locales.forEach((l, i) => {
    const p = Math.max(l.ratio * l.superficie, C.localesMinimo);
    if (l.ratio < C.localesWm2) t.aviso('advertencia', `Local ${i + 1}: ratio inferior a ${C.localesWm2} W/m².`, 'ITC-BT-10 ap. 3.3');
    Ploc += t.paso({ id: `loc${i + 1}`, titulo: `Local u oficina ${i + 1}`, simbolo: `P_{loc,${i + 1}}`, formula: `\\max(r\\cdot S;\\;${texMiles(C.localesMinimo)})`,
      sustitucion: `\\max(${tex(l.ratio)}\\cdot ${tex(l.superficie)};\\;${texMiles(C.localesMinimo)})`, valor: p, unidad: 'W', referencia: 'ITC-BT-10 ap. 3.3' });
  });

  let Pgar = 0;
  d.garajes.forEach((g, i) => {
    const r = g.ventilacion === 'natural' ? C.garajeNaturalWm2 : C.garajeForzadaWm2;
    Pgar += t.paso({ id: `gar${i + 1}`, titulo: `Garaje ${i + 1} (ventilación ${g.ventilacion})`, simbolo: `P_{gar,${i + 1}}`,
      formula: `\\max(${r}\\cdot S;\\;${texMiles(C.garajeMinimo)})`, sustitucion: `\\max(${r}\\cdot ${tex(g.superficie)};\\;${texMiles(C.garajeMinimo)})`,
      valor: Math.max(r * g.superficie, C.garajeMinimo), unidad: 'W', referencia: 'ITC-BT-10 ap. 3.4' });
  });

  let PVE = 0;
  if (d.plazasVE > 0) {
    t.usarTabla(SIMULTANEIDAD_VE);
    const fs = d.conSPL ? SIMULTANEIDAD_VE.datos.conSPL : SIMULTANEIDAD_VE.datos.sinSPL;
    PVE = t.paso({ id: 'PVE', titulo: 'Recarga de vehículo eléctrico', simbolo: 'P_{VE}', formula: `${texMiles(C.vePotenciaPunto)}\\cdot 0{,}1\\cdot N\\cdot f_s`,
      sustitucion: `${texMiles(C.vePotenciaPunto)}\\cdot 0{,}1\\cdot ${d.plazasVE}\\cdot ${tex(fs)}`, valor: C.vePotenciaPunto * C.veFraccionPlazas * d.plazasVE * fs,
      unidad: 'W', referencia: 'ITC-BT-10 ap. 3.4 / ITC-BT-52', nota: d.conSPL ? 'Con sistema de protección de la LGA (SPL)' : 'Sin SPL' });
  }

  const Ptotal = t.paso({ id: 'Ptotal', titulo: 'Previsión de carga total del edificio', simbolo: 'P', formula: 'P_1+P_2+P_{loc}+P_{gar}+P_{VE}',
    sustitucion: [Pviv, Psg, Ploc, Pgar, PVE].map((x) => texMiles(x)).join('+'), valor: Pviv + Psg + Ploc + Pgar + PVE, unidad: 'W', referencia: ref });
  const I = t.paso({ id: 'I', titulo: 'Intensidad de cálculo (trifásica)', simbolo: 'I', formula: 'P/(\\sqrt{3}\\cdot U\\cdot\\cos\\varphi)',
    sustitucion: `${texMiles(Ptotal)}/(\\sqrt{3}\\cdot ${tex(d.U)}\\cdot ${tex(d.cosPhi)})`, valor: Ptotal / (Math.sqrt(3) * d.U * d.cosPhi), unidad: 'A' });

  return t.resultado({ nViviendas: n, coeficiente: coef, Pviviendas: Pviv, PserviciosGenerales: Psg, Plocales: Ploc, Pgarajes: Pgar, PVE, Ptotal, I });
}

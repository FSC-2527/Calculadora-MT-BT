import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex, texMiles } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, factorPotencia, positivo } from '../../comun/validacion';
import { interpolar } from '../../comun/tablas';
import { DENSIDAD_LAT_07 } from '../../../data/normativa/mt/itc-lat-07';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO MT-2 — Caída de tensión y pérdidas en líneas MT trifásicas.
 * ΔU = √3·I·L·(R cos φ + X sen φ) ; ΔU% = 100·ΔU/U ; P_p = 3·I²·R·L
 * Reactancia por geometría: X = 2πf·(0,05 + 0,2·ln(DMG/r))·10⁻³ Ω/km
 * Línea aérea: I ≤ δ·S·k (ITC-LAT 07 tabla 11).
 */

export const esquemaCaidaMT = z.object({
  U: positivo('Tensión de línea U'),
  P: positivo('Potencia activa P'),
  cosPhi: factorPotencia(),
  L: positivo('Longitud L (km)'),
  R: positivo('Resistencia R (Ω/km)'),
  X: positivo('Reactancia X (Ω/km)').optional(),
  /** Geometría para calcular X si no se da. */
  DMG: positivo('Distancia media geométrica').optional(),
  radio: positivo('Radio del conductor').optional(),
  f: positivo('Frecuencia').default(50),
  limitePct: positivo('Límite de caída').optional(),
  /** Comprobación térmica de conductor desnudo (ITC-LAT 07). */
  conductorDesnudo: z.object({
    material: z.enum(['Cu', 'Al', 'aleacion']),
    seccion: positivo('Sección total'),
    composicion: z.enum(['', '30+7', '6+1', '26+7', '54+7', '45+7']).default(''),
  }).optional(),
}).refine((d) => d.X !== undefined || (d.DMG !== undefined && d.radio !== undefined), { error: 'Indique X o bien DMG y radio del conductor', path: ['X'] });

export type EntradaCaidaMT = z.input<typeof esquemaCaidaMT>;
export interface SalidaCaidaMT { I: number; X: number; deltaU: number; deltaUPct: number; perdidas: number; perdidasPct: number; Iadm?: number }

export function calcularCaidaMT(entrada: EntradaCaidaMT): Resultado<SalidaCaidaMT> {
  const d = exigir(esquemaCaidaMT, entrada);
  const t = new Traza();
  t.norma('ITC-LAT 07 ap. 4.1 (cálculos eléctricos)');
  const sen = Math.sqrt(1 - d.cosPhi ** 2);
  let X = d.X;
  if (X === undefined) {
    X = t.paso({ id: 'X', titulo: 'Reactancia por km a partir de la geometría', simbolo: 'X', formula: '2\\pi f\\cdot(0{,}05+0{,}2\\ln(DMG/r))\\cdot 10^{-3}',
      sustitucion: `2\\pi\\cdot ${tex(d.f)}\\cdot(0{,}05+0{,}2\\ln(${tex(d.DMG!)}/${tex(d.radio!, 4)}))\\cdot 10^{-3}`,
      valor: 2 * Math.PI * d.f * (0.05 + 0.2 * Math.log(d.DMG! / d.radio!)) * 1e-3, unidad: 'Ω/km', nota: 'DMG y r en las mismas unidades' });
  }
  const I = t.paso({ id: 'I', titulo: 'Intensidad de la línea', simbolo: 'I', formula: 'P/(\\sqrt{3}\\cdot U\\cdot\\cos\\varphi)',
    sustitucion: `${texMiles(d.P)}/(\\sqrt{3}\\cdot ${texMiles(d.U)}\\cdot ${tex(d.cosPhi)})`, valor: d.P / (Math.sqrt(3) * d.U * d.cosPhi), unidad: 'A' });
  const dU = t.paso({ id: 'dU', titulo: 'Caída de tensión', simbolo: '\\Delta U', formula: '\\sqrt{3}\\cdot I\\cdot L\\cdot(R\\cos\\varphi+X\\sin\\varphi)',
    sustitucion: `\\sqrt{3}\\cdot ${tex(I)}\\cdot ${tex(d.L)}\\cdot(${tex(d.R, 4)}\\cdot ${tex(d.cosPhi)}+${tex(X, 4)}\\cdot ${tex(sen, 4)})`,
    valor: Math.sqrt(3) * I * d.L * (d.R * d.cosPhi + X * sen), unidad: 'V' });
  const dUp = t.paso({ id: 'dUpct', titulo: 'Caída de tensión porcentual', simbolo: '\\Delta U\\%', formula: '100\\cdot\\Delta U/U', sustitucion: `100\\cdot ${tex(dU)}/${texMiles(d.U)}`, valor: (100 * dU) / d.U, unidad: '%' });
  const Pp = t.paso({ id: 'Pp', titulo: 'Pérdidas de potencia', simbolo: 'P_p', formula: '3\\cdot I^2\\cdot R\\cdot L', sustitucion: `3\\cdot ${tex(I)}^2\\cdot ${tex(d.R, 4)}\\cdot ${tex(d.L)}`, valor: 3 * I ** 2 * d.R * d.L, unidad: 'W' });
  const Ppp = t.paso({ id: 'Pppct', titulo: 'Pérdidas porcentuales', simbolo: 'P_p\\%', formula: '100\\cdot P_p/P', sustitucion: `100\\cdot ${texMiles(Pp)}/${texMiles(d.P)}`, valor: (100 * Pp) / d.P, unidad: '%' });
  t.aviso('info', 'Use la resistencia a la temperatura de servicio (p. ej. 90/105 °C en cables, 75-85 °C en conductores desnudos) para un resultado conservador.');

  if (d.limitePct !== undefined) {
    t.comprobar({ id: 'limite', descripcion: 'Caída de tensión dentro del límite de proyecto', expresion: `\\Delta U\\% \\le ${tex(d.limitePct)}`,
      valor: dUp, operador: '<=', limite: d.limitePct, unidad: '%', referencia: 'Criterio de proyecto / distribuidora' });
  } else {
    t.aviso('info', 'La ITC-LAT no fija un límite de caída de tensión: indíquelo según el criterio de la distribuidora o del proyecto.');
  }

  let Iadm: number | undefined;
  if (d.conductorDesnudo) {
    const c = d.conductorDesnudo;
    t.usarTabla(DENSIDAD_LAT_07);
    const tabla = Object.fromEntries(Object.entries(DENSIDAD_LAT_07.datos.tabla).filter(([, v]) => v[c.material] !== null).map(([k, v]) => [k, v[c.material]!]));
    const q = interpolar(tabla, c.seccion);
    if (q.fueraDeRango) t.aviso('advertencia', 'Sección fuera de la tabla 11 de la ITC-LAT 07: se toma el extremo.', referenciaDe(DENSIDAD_LAT_07));
    const delta = t.paso({ id: 'delta', titulo: `Densidad de corriente admisible (${formatear(c.seccion)} mm²)`, simbolo: '\\delta', formula: '\\text{tabla 11}',
      valor: q.valor, unidad: 'A/mm²', referencia: referenciaDe(DENSIDAD_LAT_07), ...(q.interpolado ? { nota: 'Interpolada' } : {}) });
    const k = c.composicion ? DENSIDAD_LAT_07.datos.coefAluminioAcero[c.composicion]! : 1;
    if (c.composicion && c.material === 'Cu') t.aviso('advertencia', 'El coeficiente por composición se aplica a conductores de aluminio-acero o aleación-acero.');
    Iadm = t.paso({ id: 'Iadm', titulo: 'Intensidad máxima admisible del conductor', simbolo: 'I_{adm}', formula: '\\delta\\cdot S\\cdot k',
      sustitucion: `${tex(delta, 3)}\\cdot ${tex(c.seccion)}\\cdot ${tex(k, 3)}`, valor: delta * c.seccion * k, unidad: 'A', referencia: referenciaDe(DENSIDAD_LAT_07) });
    t.comprobar({ id: 'Iadm', descripcion: 'Intensidad de la línea no superior a la admisible', expresion: 'I \\le I_{adm}', valor: I, operador: '<=', limite: Iadm, unidad: 'A',
      referencia: 'ITC-LAT 07 ap. 4.2.1' });
  }
  return t.resultado({ I, X, deltaU: dU, deltaUPct: dUp, perdidas: Pp, perdidasPct: Ppp, ...(Iadm !== undefined ? { Iadm } : {}) });
}

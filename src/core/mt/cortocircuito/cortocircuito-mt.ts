import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { tex, texMiles } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, noNegativo, positivo } from '../../comun/validacion';

/**
 * MÓDULO MT-3 — Cortocircuito trifásico en MT (UNE-EN 60909-0), alejado de generadores.
 * Z_Q = c·Un²/S"kQ ; X_Q = Z_Q/√(1+(R/X)²) ; R_Q = (R/X)·X_Q
 * I"k3 = c·Un/(√3·|Zk|) ; κ = 1,02 + 0,98·e^(−3R/X) ; ip = κ·√2·I"k3 ; I"k2 = (√3/2)·I"k3
 */

export const esquemaCortocircuitoMT = z.object({
  Un: positivo('Tensión nominal Un'),
  SccRed: positivo('Potencia de cortocircuito de la red'),
  RXRed: noNegativo('Relación R/X de la red').default(0.1),
  c: positivo('Factor de tensión c').default(1.1),
  tramos: z.array(z.object({
    nombre: z.string().default(''),
    longitud: positivo('Longitud (km)'),
    R: noNegativo('R (Ω/km)'),
    X: noNegativo('X (Ω/km)'),
  })).default([]),
  /** Poder de corte / intensidad de corta duración de la aparamenta (A). */
  Icw: positivo('Intensidad admisible de la aparamenta').optional(),
});

export type EntradaCortocircuitoMT = z.input<typeof esquemaCortocircuitoMT>;
export interface SalidaCortocircuitoMT { RQ: number; XQ: number; R: number; X: number; Ik3: number; Ik2: number; kappa: number; ip: number; Sk: number }

export function calcularCortocircuitoMT(entrada: EntradaCortocircuitoMT): Resultado<SalidaCortocircuitoMT> {
  const d = exigir(esquemaCortocircuitoMT, entrada);
  const t = new Traza();
  const ref = 'UNE-EN 60909-0';
  t.norma(ref);
  const ZQ = t.paso({ id: 'ZQ', titulo: 'Impedancia de la red aguas arriba', simbolo: 'Z_Q', formula: 'c\\cdot U_n^2/S"_{kQ}',
    sustitucion: `${tex(d.c)}\\cdot ${texMiles(d.Un)}^2/${texMiles(d.SccRed)}`, valor: (d.c * d.Un ** 2) / d.SccRed, unidad: 'Ω', referencia: ref });
  const XQ = t.paso({ id: 'XQ', titulo: 'Reactancia de la red', simbolo: 'X_Q', formula: 'Z_Q/\\sqrt{1+(R/X)^2}', sustitucion: `${tex(ZQ, 4)}/\\sqrt{1+${tex(d.RXRed)}^2}`,
    valor: ZQ / Math.sqrt(1 + d.RXRed ** 2), unidad: 'Ω' });
  const RQ = t.paso({ id: 'RQ', titulo: 'Resistencia de la red', simbolo: 'R_Q', formula: '(R/X)\\cdot X_Q', sustitucion: `${tex(d.RXRed)}\\cdot ${tex(XQ, 4)}`, valor: d.RXRed * XQ, unidad: 'Ω' });

  let R = RQ;
  let X = XQ;
  d.tramos.forEach((tr, i) => {
    const n = tr.nombre || `tramo ${i + 1}`;
    R += t.paso({ id: `R${i + 1}`, titulo: `Resistencia de ${n}`, simbolo: `R_{${i + 1}}`, formula: 'r\\cdot L', sustitucion: `${tex(tr.R, 4)}\\cdot ${tex(tr.longitud)}`, valor: tr.R * tr.longitud, unidad: 'Ω' });
    X += t.paso({ id: `X${i + 1}`, titulo: `Reactancia de ${n}`, simbolo: `X_{${i + 1}}`, formula: 'x\\cdot L', sustitucion: `${tex(tr.X, 4)}\\cdot ${tex(tr.longitud)}`, valor: tr.X * tr.longitud, unidad: 'Ω' });
  });
  if (d.tramos.length) {
    t.paso({ id: 'Rk', titulo: 'Resistencia total hasta el punto de defecto', simbolo: 'R_k', formula: 'R_Q+\\sum R_i', valor: R, unidad: 'Ω' });
    t.paso({ id: 'Xk', titulo: 'Reactancia total hasta el punto de defecto', simbolo: 'X_k', formula: 'X_Q+\\sum X_i', valor: X, unidad: 'Ω' });
    t.aviso('info', 'R de las líneas a 20 °C para la Icc máxima (UNE-EN 60909-0); use la R del fabricante a 20 °C.');
  }
  const Zk = Math.hypot(R, X);
  t.paso({ id: 'Zk', titulo: 'Impedancia de cortocircuito', simbolo: 'Z_k', formula: '\\sqrt{R_k^2+X_k^2}', sustitucion: `\\sqrt{${tex(R, 4)}^2+${tex(X, 4)}^2}`, valor: Zk, unidad: 'Ω' });
  const Ik3 = t.paso({ id: 'Ik3', titulo: 'Intensidad de cortocircuito trifásica inicial', simbolo: 'I"_{k3}', formula: 'c\\cdot U_n/(\\sqrt{3}\\cdot Z_k)',
    sustitucion: `${tex(d.c)}\\cdot ${texMiles(d.Un)}/(\\sqrt{3}\\cdot ${tex(Zk, 4)})`, valor: (d.c * d.Un) / (Math.sqrt(3) * Zk), unidad: 'A', referencia: ref });
  const RX = X > 0 ? R / X : Infinity;
  const kappa = t.paso({ id: 'kappa', titulo: 'Factor de cresta', simbolo: '\\kappa', formula: '1{,}02+0{,}98\\cdot e^{-3R/X}', sustitucion: `1{,}02+0{,}98\\cdot e^{-3\\cdot ${tex(RX, 4)}}`,
    valor: 1.02 + 0.98 * Math.exp(-3 * RX), unidad: '', referencia: ref });
  const ip = t.paso({ id: 'ip', titulo: 'Corriente de cresta', simbolo: 'i_p', formula: '\\kappa\\cdot\\sqrt{2}\\cdot I"_{k3}', sustitucion: `${tex(kappa, 3)}\\cdot\\sqrt{2}\\cdot ${texMiles(Ik3)}`,
    valor: kappa * Math.SQRT2 * Ik3, unidad: 'A', referencia: ref });
  const Ik2 = t.paso({ id: 'Ik2', titulo: 'Intensidad de cortocircuito bifásica', simbolo: 'I"_{k2}', formula: '(\\sqrt{3}/2)\\cdot I"_{k3}', sustitucion: `0{,}866\\cdot ${texMiles(Ik3)}`,
    valor: (Math.sqrt(3) / 2) * Ik3, unidad: 'A', referencia: ref });
  const Sk = t.paso({ id: 'Sk', titulo: 'Potencia de cortocircuito en el punto', simbolo: 'S"_k', formula: '\\sqrt{3}\\cdot U_n\\cdot I"_{k3}', sustitucion: `\\sqrt{3}\\cdot ${texMiles(d.Un)}\\cdot ${texMiles(Ik3)}`,
    valor: Math.sqrt(3) * d.Un * Ik3, unidad: 'VA' });
  if (d.Icw !== undefined) {
    t.comprobar({ id: 'Icw', descripcion: 'Aparamenta adecuada a la Icc del punto', expresion: 'I"_{k3} \\le I_{cw}', valor: Ik3, operador: '<=', limite: d.Icw, unidad: 'A', referencia: 'ITC-RAT 06 / UNE-EN 62271' });
  }
  return t.resultado({ RQ, XQ, R, X, Ik3, Ik2, kappa, ip, Sk });
}

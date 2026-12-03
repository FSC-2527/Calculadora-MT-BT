import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex, texMiles } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, factorPotencia, noNegativo, positivo } from '../../comun/validacion';

/**
 * MÓDULO MT-5 — Transformador trifásico.
 * In = S/(√3·U) ; I"k2 = c·U2/(√3·(Z_Q + Z_T)) con Z_T = ucc·U2²/S (red infinita: In2/ucc)
 * P_pérd = P0 + C²·Pk ; η = C·S·cos φ/(C·S·cos φ + P0 + C²·Pk)
 * εR = Pk/S ; εX = √(ucc² − εR²) ; ΔU% = C(εR cos φ + εX sen φ) + C²(εX cos φ − εR sen φ)²/200
 */

export const esquemaTransformador = z.object({
  S: positivo('Potencia asignada S'),
  U1: positivo('Tensión primaria U1'),
  U2: positivo('Tensión secundaria U2'),
  ucc: positivo('Tensión de cortocircuito ucc').refine((x) => x < 30, { error: 'ucc en %, normalmente 4 a 8 %' }),
  P0: noNegativo('Pérdidas en vacío P0').optional(),
  Pk: noNegativo('Pérdidas en carga Pk').optional(),
  C: positivo('Índice de carga C').default(1),
  cosPhi: factorPotencia().default(0.9),
  SccRed: positivo('Potencia de cortocircuito de la red').optional(),
  c: positivo('Factor c').default(1.05),
});

export type EntradaTransformador = z.input<typeof esquemaTransformador>;
export interface SalidaTransformador {
  I1n: number; I2n: number; Icc2: number; Icc2RedInfinita: number; Icc1: number;
  perdidas?: number; rendimiento?: number; caidaPct?: number; Cmax?: number;
}

export function calcularTransformador(entrada: EntradaTransformador): Resultado<SalidaTransformador> {
  const d = exigir(esquemaTransformador, entrada);
  const t = new Traza();
  t.norma('UNE-EN 60076-1');
  const u = d.ucc / 100;
  const I1n = t.paso({ id: 'I1n', titulo: 'Intensidad asignada del primario', simbolo: 'I_{1n}', formula: 'S/(\\sqrt{3}\\cdot U_1)', sustitucion: `${texMiles(d.S)}/(\\sqrt{3}\\cdot ${texMiles(d.U1)})`, valor: d.S / (Math.sqrt(3) * d.U1), unidad: 'A' });
  const I2n = t.paso({ id: 'I2n', titulo: 'Intensidad asignada del secundario', simbolo: 'I_{2n}', formula: 'S/(\\sqrt{3}\\cdot U_2)', sustitucion: `${texMiles(d.S)}/(\\sqrt{3}\\cdot ${texMiles(d.U2)})`, valor: d.S / (Math.sqrt(3) * d.U2), unidad: 'A' });
  const IccInf = t.paso({ id: 'IccInf', titulo: 'Icc en bornes BT con red de potencia infinita', simbolo: 'I_{cc2,\\infty}', formula: 'I_{2n}/u_{cc}', sustitucion: `${tex(I2n)}/${tex(u, 3)}`, valor: I2n / u, unidad: 'A' });
  let Icc2 = IccInf;
  if (d.SccRed !== undefined) {
    const ZT = t.paso({ id: 'ZT', titulo: 'Impedancia del transformador referida a BT', simbolo: 'Z_T', formula: 'u_{cc}\\cdot U_2^2/S', sustitucion: `${tex(u, 3)}\\cdot ${tex(d.U2)}^2/${texMiles(d.S)}`, valor: (u * d.U2 ** 2) / d.S, unidad: 'Ω', referencia: 'UNE-EN 60909-0' });
    const ZQ = t.paso({ id: 'ZQ', titulo: 'Impedancia de la red referida a BT', simbolo: 'Z_Q', formula: '1{,}1\\cdot U_2^2/S"_{kQ}', sustitucion: `1{,}1\\cdot ${tex(d.U2)}^2/${texMiles(d.SccRed)}`, valor: (1.1 * d.U2 ** 2) / d.SccRed, unidad: 'Ω', referencia: 'UNE-EN 60909-0' });
    Icc2 = t.paso({ id: 'Icc2', titulo: 'Icc trifásica en bornes BT (red + trafo, suma escalar)', simbolo: 'I"_{k2}', formula: 'c\\cdot U_2/(\\sqrt{3}\\cdot(Z_Q+Z_T))',
      sustitucion: `${tex(d.c)}\\cdot ${tex(d.U2)}/(\\sqrt{3}\\cdot(${tex(ZQ, 5)}+${tex(ZT, 5)}))`, valor: (d.c * d.U2) / (Math.sqrt(3) * (ZQ + ZT)), unidad: 'A', referencia: 'UNE-EN 60909-0',
      nota: 'Suma escalar de módulos: ligeramente conservadora a la baja. Use el módulo Cortocircuito BT para un cálculo vectorial.' });
  }
  const Icc1 = t.paso({ id: 'Icc1', titulo: 'Corriente en el primario durante el cortocircuito en BT', simbolo: 'I_{cc1}', formula: 'I"_{k2}\\cdot U_2/U_1', sustitucion: `${texMiles(Icc2)}\\cdot ${tex(d.U2)}/${texMiles(d.U1)}`, valor: (Icc2 * d.U2) / d.U1, unidad: 'A' });

  const sal: SalidaTransformador = { I1n, I2n, Icc2, Icc2RedInfinita: IccInf, Icc1 };
  const sen = Math.sqrt(1 - d.cosPhi ** 2);
  if (d.P0 !== undefined && d.Pk !== undefined) {
    const P = t.paso({ id: 'Pperd', titulo: `Pérdidas totales al ${formatear(d.C * 100)} % de carga`, simbolo: 'P_{p}', formula: 'P_0+C^2\\cdot P_k', sustitucion: `${texMiles(d.P0)}+${tex(d.C)}^2\\cdot ${texMiles(d.Pk)}`, valor: d.P0 + d.C ** 2 * d.Pk, unidad: 'W' });
    const Pu = d.C * d.S * d.cosPhi;
    sal.perdidas = P;
    sal.rendimiento = t.paso({ id: 'eta', titulo: 'Rendimiento', simbolo: '\\eta', formula: 'C S\\cos\\varphi/(C S\\cos\\varphi+P_p)', sustitucion: `${texMiles(Pu)}/(${texMiles(Pu)}+${texMiles(P)})`, valor: (100 * Pu) / (Pu + P), unidad: '%' });
    sal.Cmax = t.paso({ id: 'Copt', titulo: 'Índice de carga de rendimiento máximo', simbolo: 'C_{\\eta,max}', formula: '\\sqrt{P_0/P_k}', sustitucion: `\\sqrt{${texMiles(d.P0)}/${texMiles(d.Pk)}}`, valor: d.Pk > 0 ? Math.sqrt(d.P0 / d.Pk) : 1, unidad: '' });
    const eR = t.paso({ id: 'eR', titulo: 'Caída resistiva', simbolo: '\\varepsilon_R', formula: '100\\cdot P_k/S', sustitucion: `100\\cdot ${texMiles(d.Pk)}/${texMiles(d.S)}`, valor: (100 * d.Pk) / d.S, unidad: '%' });
    if (eR >= d.ucc) throw new Error('Pk/S no puede ser mayor que ucc: revise los datos');
    const eX = t.paso({ id: 'eX', titulo: 'Caída inductiva', simbolo: '\\varepsilon_X', formula: '\\sqrt{u_{cc}^2-\\varepsilon_R^2}', sustitucion: `\\sqrt{${tex(d.ucc)}^2-${tex(eR, 4)}^2}`, valor: Math.sqrt(d.ucc ** 2 - eR ** 2), unidad: '%' });
    sal.caidaPct = t.paso({ id: 'dU', titulo: 'Caída de tensión con la carga', simbolo: '\\Delta U\\%', formula: 'C(\\varepsilon_R\\cos\\varphi+\\varepsilon_X\\sin\\varphi)+\\dfrac{C^2(\\varepsilon_X\\cos\\varphi-\\varepsilon_R\\sin\\varphi)^2}{200}',
      sustitucion: `${tex(d.C)}(${tex(eR, 4)}\\cdot ${tex(d.cosPhi)}+${tex(eX, 4)}\\cdot ${tex(sen, 4)})+\\dfrac{${tex(d.C)}^2(${tex(eX, 4)}\\cdot ${tex(d.cosPhi)}-${tex(eR, 4)}\\cdot ${tex(sen, 4)})^2}{200}`,
      valor: d.C * (eR * d.cosPhi + eX * sen) + (d.C ** 2 * (eX * d.cosPhi - eR * sen) ** 2) / 200, unidad: '%', referencia: 'UNE-EN 60076-1 (anexo de caída de tensión)' });
  } else {
    t.aviso('info', 'Indique P0 y Pk (protocolo de ensayo o Reglamento UE 548/2014) para calcular pérdidas, rendimiento y caída de tensión.');
  }
  return t.resultado(sal);
}

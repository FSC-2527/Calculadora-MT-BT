import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { tex, texMiles } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, positivo } from '../../comun/validacion';

/**
 * MÓDULO MT-7 — Sistema por unidad.
 * Zb = Ub²/Sb ; Ib = Sb/(√3·Ub) ; Z_pu = Z_Ω/Zb
 * Cambio de base: Z_pu,n = Z_pu,v·(Sb,n/Sb,v)·(Ub,v/Ub,n)²
 */

export const esquemaPorUnidad = z.discriminatedUnion('modo', [
  z.object({ modo: z.literal('cambio-base'), Zpu: positivo('Z en p.u.'), SbV: positivo('Sb antigua'), UbV: positivo('Ub antigua'), SbN: positivo('Sb nueva'), UbN: positivo('Ub nueva') }),
  z.object({ modo: z.literal('ohm-a-pu'), Z: positivo('Z en ohmios'), Sb: positivo('Potencia base'), Ub: positivo('Tensión base') }),
  z.object({ modo: z.literal('pu-a-ohm'), Zpu: positivo('Z en p.u.'), Sb: positivo('Potencia base'), Ub: positivo('Tensión base') }),
]);

export type EntradaPorUnidad = z.input<typeof esquemaPorUnidad>;
export interface SalidaPorUnidad { Zb: number; Ib: number; Zpu?: number; Zohm?: number }

export function calcularPorUnidad(entrada: EntradaPorUnidad): Resultado<SalidaPorUnidad> {
  const d = exigir(esquemaPorUnidad, entrada);
  const t = new Traza();
  t.norma('Sistema por unidad (teoría de redes)');
  const Sb = d.modo === 'cambio-base' ? d.SbN : d.Sb;
  const Ub = d.modo === 'cambio-base' ? d.UbN : d.Ub;
  const Zb = t.paso({ id: 'Zb', titulo: 'Impedancia base', simbolo: 'Z_b', formula: 'U_b^2/S_b', sustitucion: `${texMiles(Ub)}^2/${texMiles(Sb)}`, valor: Ub ** 2 / Sb, unidad: 'Ω' });
  const Ib = t.paso({ id: 'Ib', titulo: 'Intensidad base', simbolo: 'I_b', formula: 'S_b/(\\sqrt{3}\\cdot U_b)', sustitucion: `${texMiles(Sb)}/(\\sqrt{3}\\cdot ${texMiles(Ub)})`, valor: Sb / (Math.sqrt(3) * Ub), unidad: 'A' });
  if (d.modo === 'cambio-base') {
    const Zpu = t.paso({ id: 'Zpu', titulo: 'Impedancia en la nueva base', simbolo: 'Z_{pu,n}', formula: 'Z_{pu,v}\\cdot\\dfrac{S_{b,n}}{S_{b,v}}\\cdot\\left(\\dfrac{U_{b,v}}{U_{b,n}}\\right)^2',
      sustitucion: `${tex(d.Zpu, 4)}\\cdot\\dfrac{${texMiles(d.SbN)}}{${texMiles(d.SbV)}}\\cdot\\left(\\dfrac{${texMiles(d.UbV)}}{${texMiles(d.UbN)}}\\right)^2`,
      valor: d.Zpu * (d.SbN / d.SbV) * (d.UbV / d.UbN) ** 2, unidad: 'p.u.' });
    return t.resultado({ Zb, Ib, Zpu, Zohm: Zpu * Zb });
  }
  if (d.modo === 'ohm-a-pu') {
    const Zpu = t.paso({ id: 'Zpu', titulo: 'Impedancia en por unidad', simbolo: 'Z_{pu}', formula: 'Z/Z_b', sustitucion: `${tex(d.Z, 4)}/${tex(Zb, 4)}`, valor: d.Z / Zb, unidad: 'p.u.' });
    return t.resultado({ Zb, Ib, Zpu, Zohm: d.Z });
  }
  const Zohm = t.paso({ id: 'Zohm', titulo: 'Impedancia en ohmios', simbolo: 'Z', formula: 'Z_{pu}\\cdot Z_b', sustitucion: `${tex(d.Zpu, 4)}\\cdot ${tex(Zb, 4)}`, valor: d.Zpu * Zb, unidad: 'Ω' });
  return t.resultado({ Zb, Ib, Zpu: d.Zpu, Zohm });
}

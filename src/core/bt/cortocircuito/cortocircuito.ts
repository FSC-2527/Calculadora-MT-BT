import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { tex } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { enRango, exigir, material, noNegativo, positivo } from '../../comun/validacion';
import { referenciaDe } from '../../../data/normativa/esquema';
import { FACTOR_C, TEMPERATURA_ICC_MIN } from '../../../data/normativa/comun/cortocircuito-60909';
import { REACTANCIA_BT_DEFECTO, RESISTENCIA_60228 } from '../../../data/normativa/comun/conductores';
import { resistencia20 } from '../conductores/resistencia';

/**
 * MÓDULO BT-4 — Cortocircuito en BT según UNE-EN 60909-0:2016.
 *
 * Icc máxima (trifásica):    I"k3 = cmax·Un / (√3·|Z1|)          con R de cables a 20 °C y KT
 * Corriente de cresta:       ip = κ·√2·I"k3 ;  κ = 1,02 + 0,98·e^(−3R/X)
 * Icc mínima bifásica:       I"k2 = cmin·Un / (2·|Z1|)            con R de cables a θe
 * Icc mínima fase-neutro/PE: I"k1 = √3·cmin·Un / |2Z1 + Z0|
 *    que, con transformador Dyn (Z0T = ZT) y cables, equivale al método del bucle:
 *    I"k1 = cmin·(Un/√3) / |⅔·ZQ + ZT + Σ(Zfase + Zretorno)|
 */

const esquemaTramo = z.object({
  nombre: z.string().default(''),
  longitud: positivo('Longitud del tramo'),
  material,
  seccion: positivo('Sección de fase'),
  /** Sección del conductor de retorno (neutro o PE) para la Icc mínima fase-tierra/neutro. */
  seccionRetorno: positivo('Sección de retorno').optional(),
  conductoresParalelo: z.number().int().min(1).max(12).default(1),
  clase: z.enum(['clase2', 'clase5']).default('clase2'),
  reactancia: noNegativo('Reactancia').default(REACTANCIA_BT_DEFECTO.datos.ohmPorKm),
});
export type TramoCable = z.input<typeof esquemaTramo>;

const esquemaOrigen = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('red-trafo'),
    /** Potencia de cortocircuito de la red MT (VA). */
    SkQmax: positivo('Scc máxima de la red'),
    SkQmin: positivo('Scc mínima de la red').optional(),
    /** Potencia asignada del transformador (VA). */
    Sr: positivo('Potencia del transformador'),
    /** Tensión de cortocircuito (%). */
    ukr: enRango('Tensión de cortocircuito ucc', 1, 20, '%'),
    /** Pérdidas en carga (cortocircuito) a intensidad asignada (W). */
    Pkr: positivo('Pérdidas en cortocircuito'),
    /** Tensión asignada del secundario en vacío (V); en España suele ser 420 V (B2). */
    UrBT: positivo('Tensión secundaria del transformador').default(420),
    /** Número de transformadores iguales en paralelo. */
    nTrafos: z.number().int().min(1).max(4).default(1),
  }),
  z.object({
    tipo: z.literal('icc-conocida'),
    /** Icc trifásica máxima en el origen (A), p. ej. facilitada por la distribuidora. */
    Ik3: positivo('Icc en el origen'),
    /** Relación R/X de la impedancia aguas arriba. */
    RX: noNegativo('R/X').default(0.3),
  }),
  z.object({
    tipo: z.literal('impedancia'),
    R: noNegativo('R aguas arriba'),
    X: positivo('X aguas arriba'),
  }),
]);

export const esquemaCortocircuitoBT = z.object({
  /** Tensión nominal de la red BT (V, entre fases). */
  Un: positivo('Tensión nominal').default(400),
  origen: esquemaOrigen,
  tramos: z.array(esquemaTramo).default([]),
  /** Temperatura final del conductor para la Icc mínima (°C). */
  temperaturaFinal: enRango('Temperatura final', 20, 250, '°C').default(TEMPERATURA_ICC_MIN.datos.temperaturaDefecto),
});

export type EntradaCortocircuitoBT = z.input<typeof esquemaCortocircuitoBT>;

export interface NodoCortocircuito {
  nombre: string;
  /** Impedancia directa acumulada para Icc máxima (Ω). */
  R1max: number;
  X1max: number;
  Ik3max: number;
  kappa: number;
  ip: number;
  Ik2min: number;
  Ik1min: number;
}

export interface SalidaCortocircuitoBT {
  nodos: NodoCortocircuito[];
  /** Valores en el punto final (último nodo). */
  IkMax: number;
  IkMin: number;
  ip: number;
}

interface Z { R: number; X: number }
const suma = (a: Z, b: Z): Z => ({ R: a.R + b.R, X: a.X + b.X });
const esc = (a: Z, k: number): Z => ({ R: a.R * k, X: a.X * k });
const mod = (a: Z) => Math.hypot(a.R, a.X);
const zTex = (z: Z) => `${tex(z.R * 1000)} + j${tex(z.X * 1000)}`;

export function calcularCortocircuitoBT(entrada: EntradaCortocircuitoBT): Resultado<SalidaCortocircuitoBT> {
  const d = exigir(esquemaCortocircuitoBT, entrada);
  const t = new Traza();
  const { cmax, cmin } = FACTOR_C.datos.BT;
  const { cmax: cQmax, cmin: cQmin } = FACTOR_C.datos.MT;
  t.usarTabla(FACTOR_C);
  const Un = d.Un;

  // ---------------- Impedancias de la fuente ----------------
  let Z1sMax: Z; // directa, para Icc máxima
  let Z1sMin: Z; // directa, para Icc mínima
  let ZbucleS: Z; // (2·Z1 + Z0)/3 de la fuente, para Icc mínima fase-neutro

  const o = d.origen;
  if (o.tipo === 'red-trafo') {
    const U2 = o.UrBT ** 2;
    const ZQmax = t.paso({ id: 'ZQ', titulo: 'Impedancia de la red MT referida a BT (máx. Icc)', simbolo: 'Z_{Qt}',
      formula: '\\dfrac{c_{Q,max}\\cdot U_{rT,BT}^2}{S\\text{"}_{kQ}}', sustitucion: `\\dfrac{${tex(cQmax)}\\cdot ${tex(o.UrBT)}^2}{${tex(o.SkQmax / 1e6)}\\cdot 10^6}`,
      valor: (cQmax * U2) / o.SkQmax, unidad: 'Ω', referencia: 'UNE-EN 60909-0:2016 (alimentación de red)' });
    const ZQmin = (cQmin * U2) / (o.SkQmin ?? o.SkQmax);
    if (o.SkQmin === undefined) t.aviso('info', 'No se ha indicado la Scc mínima de la red: se usa la máxima también para la Icc mínima.');
    const XQ = 0.995 * ZQmax;
    const ZQ: Z = { R: 0.1 * XQ, X: XQ };
    const ZQm: Z = { R: 0.1 * 0.995 * ZQmin, X: 0.995 * ZQmin };
    t.paso({ id: 'XQ', titulo: 'Reactancia de la red (RQ = 0,1·XQ)', simbolo: 'X_{Qt}', formula: '0{,}995\\cdot Z_{Qt}',
      sustitucion: `0{,}995\\cdot ${tex(ZQmax * 1000)}\\ \\mathrm{m\\Omega}`, valor: XQ, unidad: 'Ω', referencia: 'UNE-EN 60909-0:2016 (alimentación de red)' });

    const n = o.nTrafos;
    const ZTmod = t.paso({ id: 'ZT', titulo: 'Impedancia del transformador', simbolo: 'Z_T', formula: '\\dfrac{u_{kr}}{100}\\cdot\\dfrac{U_{rT}^2}{S_{rT}}',
      sustitucion: `\\dfrac{${tex(o.ukr)}}{100}\\cdot\\dfrac{${tex(o.UrBT)}^2}{${tex(o.Sr)}}`, valor: ((o.ukr / 100) * U2) / o.Sr, unidad: 'Ω',
      referencia: 'UNE-EN 60909-0:2016 (transformadores)' });
    const RT = t.paso({ id: 'RT', titulo: 'Resistencia del transformador', simbolo: 'R_T', formula: 'P_{krT}\\cdot\\dfrac{U_{rT}^2}{S_{rT}^2}',
      sustitucion: `${tex(o.Pkr)}\\cdot\\dfrac{${tex(o.UrBT)}^2}{${tex(o.Sr)}^2}`, valor: (o.Pkr * U2) / o.Sr ** 2, unidad: 'Ω',
      referencia: 'UNE-EN 60909-0:2016 (transformadores)' });
    if (RT >= ZTmod) throw new Error('Datos del transformador incoherentes: RT ≥ ZT (revise Pkr y ukr)');
    const XT = t.paso({ id: 'XT', titulo: 'Reactancia del transformador', simbolo: 'X_T', formula: '\\sqrt{Z_T^2-R_T^2}',
      sustitucion: `\\sqrt{${tex(ZTmod * 1000)}^2-${tex(RT * 1000)}^2}\\ \\mathrm{m\\Omega}`, valor: Math.sqrt(ZTmod ** 2 - RT ** 2), unidad: 'Ω' });
    const xT = XT / (U2 / o.Sr);
    const KT = t.paso({ id: 'KT', titulo: 'Factor de corrección de impedancia del transformador', simbolo: 'K_T',
      formula: '0{,}95\\cdot\\dfrac{c_{max}}{1+0{,}6\\cdot x_T}', sustitucion: `0{,}95\\cdot\\dfrac{${tex(cmax)}}{1+0{,}6\\cdot ${tex(xT, 5)}}`,
      valor: (0.95 * cmax) / (1 + 0.6 * xT), unidad: '', referencia: 'UNE-EN 60909-0:2016 (factor KT)', nota: 'Sólo para el cálculo de Icc máxima' });
    const ZT: Z = { R: RT / n, X: XT / n };
    Z1sMax = suma(ZQ, esc(ZT, KT));
    Z1sMin = suma(ZQm, ZT);
    // Dyn: la red MT no aporta secuencia homopolar; Z0T ≈ ZT (VERIFICAR con datos del fabricante)
    ZbucleS = suma(esc(ZQm, 2 / 3), ZT);
    t.aviso('verificar', 'Para la Icc mínima fase-neutro se supone transformador Dyn con Z0T = ZT. Use el dato del fabricante si dispone de él.', 'UNE-EN 60909-0:2016 (transformadores)');
    t.paso({ id: 'Z1s', titulo: 'Impedancia de la fuente en bornes BT (máx.)', simbolo: 'Z_{1,s}', formula: 'Z_{Qt} + K_T\\cdot Z_T' + (n > 1 ? '/n' : ''),
      sustitucion: `${zTex(Z1sMax)}\\ \\mathrm{m\\Omega}`, valor: mod(Z1sMax), unidad: 'Ω', ...(n > 1 ? { nota: `${n} transformadores en paralelo` } : {}) });
  } else if (o.tipo === 'icc-conocida') {
    const Zs = t.paso({ id: 'Zs', titulo: 'Impedancia aguas arriba deducida de la Icc en el origen', simbolo: 'Z_s',
      formula: '\\dfrac{c_{max}\\cdot U_n}{\\sqrt{3}\\cdot I\\text{"}_{k3}}', sustitucion: `\\dfrac{${tex(cmax)}\\cdot ${tex(Un)}}{\\sqrt{3}\\cdot ${tex(o.Ik3)}}`,
      valor: (cmax * Un) / (Math.sqrt(3) * o.Ik3), unidad: 'Ω', referencia: 'UNE-EN 60909-0:2016' });
    const X = Zs / Math.sqrt(1 + o.RX ** 2);
    Z1sMax = { R: o.RX * X, X };
    Z1sMin = Z1sMax;
    ZbucleS = Z1sMax;
    t.aviso('info', `Origen definido por la Icc conocida con R/X = ${String(o.RX).replace('.', ',')}. Para la Icc mínima se supone la misma impedancia de fuente y que la Icc fase-neutro en el origen es igual a la trifásica.`);
  } else {
    Z1sMax = { R: o.R, X: o.X };
    Z1sMin = Z1sMax;
    ZbucleS = Z1sMax;
    t.paso({ id: 'Zs', titulo: 'Impedancia aguas arriba (dato)', simbolo: 'Z_s', formula: '', sustitucion: `${zTex(Z1sMax)}\\ \\mathrm{m\\Omega}`, valor: mod(Z1sMax), unidad: 'Ω' });
  }

  // ---------------- Cálculo por nodos ----------------
  const thetaE = d.temperaturaFinal;
  const kTemp = 1 + TEMPERATURA_ICC_MIN.datos.coeficiente * (thetaE - 20);
  t.usarTabla(TEMPERATURA_ICC_MIN);

  const nodo = (nombre: string, z1max: Z, z1min: Z, zbucle: Z): NodoCortocircuito => {
    const Ik3max = (cmax * Un) / (Math.sqrt(3) * mod(z1max));
    const rx = z1max.X > 0 ? z1max.R / z1max.X : Infinity;
    const kappa = 1.02 + 0.98 * Math.exp(-3 * rx);
    return {
      nombre, R1max: z1max.R, X1max: z1max.X, Ik3max, kappa, ip: kappa * Math.SQRT2 * Ik3max,
      Ik2min: (cmin * Un) / (2 * mod(z1min)), Ik1min: (cmin * Un) / Math.sqrt(3) / mod(zbucle),
    };
  };

  const nodos: NodoCortocircuito[] = [nodo('Origen', Z1sMax, Z1sMin, ZbucleS)];
  let z1max = Z1sMax;
  let z1min = Z1sMin;
  let zb = ZbucleS;
  let usaTabla = false;
  d.tramos.forEach((tr, i) => {
    const L = tr.longitud / 1000;
    const np = tr.conductoresParalelo;
    const rf = resistencia20(tr.material, tr.seccion, tr.clase);
    const rr = resistencia20(tr.material, tr.seccionRetorno ?? tr.seccion, tr.clase);
    usaTabla ||= rf.origen === 'UNE-EN 60228';
    const Zf20: Z = { R: (rf.r20 * L) / np, X: (tr.reactancia * L) / np };
    const ZfHot: Z = { R: Zf20.R * kTemp, X: Zf20.X };
    const ZrHot: Z = { R: ((rr.r20 * L) / np) * kTemp, X: (tr.reactancia * L) / np };
    const nombre = tr.nombre || `Tramo ${i + 1}`;
    t.paso({ id: `ZL${i + 1}`, titulo: `Impedancia de fase ${nombre} (20 °C)`, simbolo: `Z_{L${i + 1}}`,
      formula: '(R_{20} + jX)\\cdot L' + (np > 1 ? '/n' : ''),
      sustitucion: `(${tex(rf.r20)} + j${tex(tr.reactancia)})\\cdot ${tex(L, 4)}${np > 1 ? '/' + np : ''} = ${zTex(Zf20)}\\ \\mathrm{m\\Omega}`,
      valor: mod(Zf20), unidad: 'Ω', nota: `${tr.material} ${tr.seccion} mm², ${tr.longitud} m` });
    z1max = suma(z1max, Zf20);
    z1min = suma(z1min, ZfHot);
    zb = suma(zb, suma(ZfHot, ZrHot));
    nodos.push(nodo(nombre, z1max, z1min, zb));
  });
  if (usaTabla) t.usarTabla(RESISTENCIA_60228);
  if (d.tramos.length > 0) {
    t.usarTabla(REACTANCIA_BT_DEFECTO);
    t.paso({ id: 'kTemp', titulo: 'Factor de resistencia a la temperatura final (Icc mínima)', simbolo: 'k_\\theta',
      formula: '1 + 0{,}004\\cdot(\\theta_e - 20)', sustitucion: `1 + 0{,}004\\cdot(${tex(thetaE)} - 20)`, valor: kTemp, unidad: '',
      referencia: referenciaDe(TEMPERATURA_ICC_MIN) });
  }

  // ---------------- Resultado en el punto final ----------------
  const fin = nodos[nodos.length - 1]!;
  t.paso({ id: 'Z1', titulo: 'Impedancia directa total en el punto (máx.)', simbolo: 'Z_1', formula: '\\sum (R + jX)',
    sustitucion: `${zTex({ R: fin.R1max, X: fin.X1max })}\\ \\mathrm{m\\Omega}`, valor: Math.hypot(fin.R1max, fin.X1max), unidad: 'Ω' });
  t.paso({ id: 'Ik3max', titulo: 'Intensidad de cortocircuito trifásica máxima', simbolo: 'I\\text{"}_{k3,max}',
    formula: '\\dfrac{c_{max}\\cdot U_n}{\\sqrt{3}\\cdot |Z_1|}', sustitucion: `\\dfrac{${tex(cmax)}\\cdot ${tex(Un)}}{\\sqrt{3}\\cdot ${tex(Math.hypot(fin.R1max, fin.X1max) * 1000)}\\cdot 10^{-3}}`,
    valor: fin.Ik3max, unidad: 'A', referencia: 'UNE-EN 60909-0:2016 (Icc trifásica)' });
  t.paso({ id: 'kappa', titulo: 'Factor de cresta', simbolo: '\\kappa', formula: '1{,}02 + 0{,}98\\cdot e^{-3R/X}',
    sustitucion: `1{,}02 + 0{,}98\\cdot e^{-3\\cdot ${tex(fin.R1max / fin.X1max)}}`, valor: fin.kappa, unidad: '', referencia: 'UNE-EN 60909-0:2016 (corriente de cresta)' });
  t.paso({ id: 'ip', titulo: 'Corriente de cresta', simbolo: 'i_p', formula: '\\kappa\\cdot\\sqrt{2}\\cdot I\\text{"}_{k3}',
    sustitucion: `${tex(fin.kappa)}\\cdot\\sqrt{2}\\cdot ${tex(fin.Ik3max)}`, valor: fin.ip, unidad: 'A', referencia: 'UNE-EN 60909-0:2016 (corriente de cresta)' });
  t.paso({ id: 'Ik2min', titulo: 'Intensidad de cortocircuito bifásica mínima', simbolo: 'I\\text{"}_{k2,min}',
    formula: '\\dfrac{c_{min}\\cdot U_n}{2\\cdot |Z_{1,min}|}', sustitucion: `\\dfrac{${tex(cmin)}\\cdot ${tex(Un)}}{2\\cdot ${tex(mod(z1min) * 1000)}\\cdot 10^{-3}}`,
    valor: fin.Ik2min, unidad: 'A', referencia: 'UNE-EN 60909-0:2016 (Icc bifásica)' });
  t.paso({ id: 'Ik1min', titulo: 'Intensidad de cortocircuito fase-neutro (o fase-PE) mínima', simbolo: 'I\\text{"}_{k1,min}',
    formula: '\\dfrac{c_{min}\\cdot U_n/\\sqrt{3}}{|Z_{bucle}|}', sustitucion: `\\dfrac{${tex(cmin)}\\cdot ${tex(Un)}/\\sqrt{3}}{${tex(mod(zb) * 1000)}\\cdot 10^{-3}}`,
    valor: fin.Ik1min, unidad: 'A', referencia: 'UNE-EN 60909-0:2016 (Icc fase-tierra)', nota: 'Bucle: ⅔·ZQ + ZT + Σ(Zfase + Zretorno) a θe' });

  return t.resultado({ nodos, IkMax: fin.Ik3max, IkMin: Math.min(fin.Ik1min, fin.Ik2min), ip: fin.ip });
}

// ---------------------------------------------------------------------------

export const esquemaIccGuia = z.object({
  /** Tensión fase-neutro (V). */
  U0: positivo('Tensión fase-neutro').default(230),
  tramos: z.array(z.object({
    nombre: z.string().default(''),
    longitud: positivo('Longitud'),
    material,
    seccion: positivo('Sección'),
  })).min(1, { error: 'Indique al menos un tramo' }),
});

/** Resistividades a 20 °C indicadas en la Guía-BT Anexo 3 (Ω·mm²/m). */
export const RESISTIVIDAD_GUIA = { Cu: 0.018, Al: 0.029 } as const;

/**
 * Método simplificado de la Guía Técnica de Aplicación del REBT (Anexo 3, sep. 2003, rev. 1):
 *   Icc = 0,8·U / R
 * U: tensión fase-neutro (230 V). R: resistencia a 20 °C desde la CGP hasta el punto,
 * calculada como en el ejemplo de la Guía: R = ρ·(2·L)/S (ida y vuelta), ρCu = 0,018 y ρAl = 0,029 Ω·mm²/m.
 * Válido cuando el CT está fuera del edificio y se desconoce la impedancia aguas arriba.
 */
export function calcularIccGuia(entrada: z.input<typeof esquemaIccGuia>): Resultado<{ R: number; Icc: number }> {
  const d = exigir(esquemaIccGuia, entrada);
  const t = new Traza();
  const ref = 'Guía Técnica de Aplicación del REBT, Anexo 3';
  let R = 0;
  d.tramos.forEach((tr, i) => {
    const rho = RESISTIVIDAD_GUIA[tr.material];
    R += t.paso({ id: `R${i + 1}`, titulo: `Resistencia ${tr.nombre || 'tramo ' + (i + 1)} (ida y vuelta, 20 °C)`, simbolo: `R_{${i + 1}}`,
      formula: '\\rho\\cdot\\dfrac{2\\cdot L}{S}', sustitucion: `${tex(rho)}\\cdot\\dfrac{2\\cdot ${tex(tr.longitud)}}{${tex(tr.seccion)}}`,
      valor: (rho * 2 * tr.longitud) / tr.seccion, unidad: 'Ω', referencia: ref });
  });
  if (d.tramos.length > 1) {
    t.paso({ id: 'R', titulo: 'Resistencia total', simbolo: 'R', formula: '\\sum R_i', valor: R, unidad: 'Ω' });
  }
  const Icc = t.paso({ id: 'Icc', titulo: 'Intensidad de cortocircuito máxima (método simplificado)', simbolo: 'I_{cc}', formula: '\\dfrac{0{,}8\\cdot U}{R}',
    sustitucion: `\\dfrac{0{,}8\\cdot ${tex(d.U0)}}{${tex(R)}}`, valor: (0.8 * d.U0) / R, unidad: 'A', referencia: ref });
  t.aviso('info', 'Método simplificado de la Guía-BT (Anexo 3): supone 0,8·U en el origen de la instalación de usuario y desprecia la reactancia. Válido cuando el CT está fuera del edificio; si no, calcule con todas las impedancias (UNE-EN 60909).', ref);
  return t.resultado({ R, Icc });
}

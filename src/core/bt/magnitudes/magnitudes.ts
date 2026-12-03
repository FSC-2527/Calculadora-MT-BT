import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { tex } from '../../comun/formato';
import type { Resultado, Sistema } from '../../comun/tipos';
import { exigir, positivo, sistema } from '../../comun/validacion';

/**
 * MÓDULO BT-1 — Magnitudes básicas: P, Q, S, I, cos φ.
 *
 * Trifásico (U = tensión de línea):  S = √3·U·I
 * Monofásico (U = tensión fase-neutro): S = U·I
 * P = S·cos φ ;  Q = S·sen φ ;  S² = P² + Q²
 *
 * Se introducen la tensión y exactamente DOS magnitudes independientes de
 * entre P, Q, S, I y cos φ (S e I no son independientes entre sí).
 */

export const esquemaMagnitudes = z
  .object({
    sistema,
    U: positivo('Tensión U'),
    P: positivo('Potencia activa P').optional(),
    Q: positivo('Potencia reactiva Q').optional(),
    S: positivo('Potencia aparente S').optional(),
    I: positivo('Intensidad I').optional(),
    cosPhi: z.number().refine((x) => x > 0 && x <= 1, { error: 'cos φ debe estar entre 0 (excluido) y 1' }).optional(),
    /** Carácter de la carga: inductiva (Q > 0) o capacitiva (Q < 0). */
    caracter: z.enum(['inductivo', 'capacitivo']).default('inductivo'),
  })
  .superRefine((d, ctx) => {
    const dados = (['P', 'Q', 'S', 'I', 'cosPhi'] as const).filter((k) => d[k] !== undefined);
    if (dados.length !== 2) {
      ctx.addIssue({ code: 'custom', path: ['_'], message: 'Introduzca exactamente dos magnitudes de entre P, Q, S, I y cos φ' });
      return;
    }
    if (d.S !== undefined && d.I !== undefined) {
      ctx.addIssue({ code: 'custom', path: ['_'], message: 'S e I no son independientes (S = k·U·I); combine una de ellas con P, Q o cos φ' });
    }
    if (d.P !== undefined && d.S !== undefined && d.P > d.S) {
      ctx.addIssue({ code: 'custom', path: ['P'], message: 'P no puede ser mayor que S' });
    }
    if (d.Q !== undefined && d.S !== undefined && d.Q > d.S) {
      ctx.addIssue({ code: 'custom', path: ['Q'], message: 'Q no puede ser mayor que S' });
    }
    if (d.cosPhi === 1 && d.Q !== undefined) {
      ctx.addIssue({ code: 'custom', path: ['cosPhi'], message: 'Con cos φ = 1 la reactiva es nula; no puede combinarse con Q' });
    }
  });

export type EntradaMagnitudes = z.input<typeof esquemaMagnitudes>;

export interface SalidaMagnitudes {
  P: number; // W
  Q: number; // var (negativo si capacitivo)
  S: number; // VA
  I: number; // A
  cosPhi: number;
  senPhi: number;
  tanPhi: number;
  phiGrados: number;
}

/** Factor k de S = k·U·I: √3 en trifásico, 1 en monofásico. */
export function factorSistema(s: Sistema): number {
  return s === 'trifasico' ? Math.sqrt(3) : 1;
}

export function calcularMagnitudes(entrada: EntradaMagnitudes): Resultado<SalidaMagnitudes> {
  const d = exigir(esquemaMagnitudes, entrada);
  const t = new Traza();
  const k = factorSistema(d.sistema);
  const tri = d.sistema === 'trifasico';
  const kTex = tri ? '\\sqrt{3}\\cdot ' : '';
  const ref = tri ? 'S = √3·U·I (trifásico)' : 'S = U·I (monofásico)';
  t.norma('Teoría de circuitos de corriente alterna');

  let S: number | undefined = d.S;
  let P = d.P;
  let Q = d.Q;
  let cos = d.cosPhi;

  if (d.I !== undefined) {
    S = t.paso({
      id: 'S', titulo: 'Potencia aparente', simbolo: 'S', formula: `${kTex}U\\cdot I`,
      sustitucion: `${kTex}${tex(d.U)}\\cdot ${tex(d.I)}`, valor: k * d.U * d.I, unidad: 'VA', nota: ref,
    });
  }

  // Resolver el triángulo de potencias con dos datos de {P, Q, S, cos φ}
  if (S !== undefined && P !== undefined) {
    cos = t.paso({ id: 'cosPhi', titulo: 'Factor de potencia', simbolo: '\\cos\\varphi', formula: 'P/S',
      sustitucion: `${tex(P)}/${tex(S)}`, valor: P / S, unidad: '' });
    Q = t.paso({ id: 'Q', titulo: 'Potencia reactiva', simbolo: 'Q', formula: '\\sqrt{S^2-P^2}',
      sustitucion: `\\sqrt{${tex(S)}^2-${tex(P)}^2}`, valor: Math.sqrt(Math.max(0, S * S - P * P)), unidad: 'var' });
  } else if (S !== undefined && Q !== undefined) {
    P = t.paso({ id: 'P', titulo: 'Potencia activa', simbolo: 'P', formula: '\\sqrt{S^2-Q^2}',
      sustitucion: `\\sqrt{${tex(S)}^2-${tex(Q)}^2}`, valor: Math.sqrt(Math.max(0, S * S - Q * Q)), unidad: 'W' });
    cos = t.paso({ id: 'cosPhi', titulo: 'Factor de potencia', simbolo: '\\cos\\varphi', formula: 'P/S',
      sustitucion: `${tex(P)}/${tex(S)}`, valor: P / S, unidad: '' });
  } else if (S !== undefined && cos !== undefined) {
    P = t.paso({ id: 'P', titulo: 'Potencia activa', simbolo: 'P', formula: 'S\\cdot\\cos\\varphi',
      sustitucion: `${tex(S)}\\cdot ${tex(cos)}`, valor: S * cos, unidad: 'W' });
    Q = t.paso({ id: 'Q', titulo: 'Potencia reactiva', simbolo: 'Q', formula: 'S\\cdot\\sin\\varphi',
      sustitucion: `${tex(S)}\\cdot ${tex(Math.sqrt(1 - cos * cos))}`, valor: S * Math.sqrt(1 - cos * cos), unidad: 'var' });
  } else if (P !== undefined && Q !== undefined) {
    S = t.paso({ id: 'S', titulo: 'Potencia aparente', simbolo: 'S', formula: '\\sqrt{P^2+Q^2}',
      sustitucion: `\\sqrt{${tex(P)}^2+${tex(Q)}^2}`, valor: Math.hypot(P, Q), unidad: 'VA' });
    cos = t.paso({ id: 'cosPhi', titulo: 'Factor de potencia', simbolo: '\\cos\\varphi', formula: 'P/S',
      sustitucion: `${tex(P)}/${tex(S)}`, valor: P / S, unidad: '' });
  } else if (P !== undefined && cos !== undefined) {
    S = t.paso({ id: 'S', titulo: 'Potencia aparente', simbolo: 'S', formula: 'P/\\cos\\varphi',
      sustitucion: `${tex(P)}/${tex(cos)}`, valor: P / cos, unidad: 'VA' });
    Q = t.paso({ id: 'Q', titulo: 'Potencia reactiva', simbolo: 'Q', formula: 'P\\cdot\\tan\\varphi',
      sustitucion: `${tex(P)}\\cdot ${tex(Math.tan(Math.acos(cos)))}`, valor: P * Math.tan(Math.acos(cos)), unidad: 'var' });
  } else if (Q !== undefined && cos !== undefined) {
    const sen = Math.sqrt(1 - cos * cos);
    S = t.paso({ id: 'S', titulo: 'Potencia aparente', simbolo: 'S', formula: 'Q/\\sin\\varphi',
      sustitucion: `${tex(Q)}/${tex(sen)}`, valor: Q / sen, unidad: 'VA' });
    P = t.paso({ id: 'P', titulo: 'Potencia activa', simbolo: 'P', formula: 'S\\cdot\\cos\\varphi',
      sustitucion: `${tex(S)}\\cdot ${tex(cos)}`, valor: S * cos, unidad: 'W' });
  }

  /* c8 ignore next 3 — el esquema garantiza que se ha resuelto */
  if (S === undefined || P === undefined || Q === undefined || cos === undefined) {
    throw new Error('Combinación de datos no resoluble');
  }

  let I = d.I;
  if (I === undefined) {
    I = t.paso({ id: 'I', titulo: 'Intensidad de línea', simbolo: 'I', formula: `\\dfrac{S}{${kTex}U}`,
      sustitucion: `\\dfrac{${tex(S)}}{${kTex}${tex(d.U)}}`, valor: S / (k * d.U), unidad: 'A', nota: ref });
  }

  const signo = d.caracter === 'capacitivo' ? -1 : 1;
  const sen = Math.sqrt(Math.max(0, 1 - cos * cos));
  const phi = (Math.acos(Math.min(1, cos)) * 180) / Math.PI;
  t.paso({ id: 'phi', titulo: 'Ángulo de desfase', simbolo: '\\varphi', formula: '\\arccos(\\cos\\varphi)',
    sustitucion: `\\arccos(${tex(cos)})`, valor: signo * phi, unidad: '°' });
  if (signo < 0) t.aviso('info', 'Carga capacitiva: Q y φ se expresan con signo negativo.');

  return t.resultado({
    P, Q: signo * Q, S, I, cosPhi: cos, senPhi: signo * sen, tanPhi: (signo * sen) / cos, phiGrados: signo * phi,
  });
}

import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { tex, texMiles } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, factorPotencia, positivo, sistema } from '../../comun/validacion';
import { normalizadoSuperior } from '../../comun/tablas';
import { BATERIAS_COMERCIALES, UMBRAL_REACTIVA } from '../../../data/normativa/bt/reactiva';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO BT-8 — Compensación de energía reactiva.
 *
 * Qc = P·(tan φ1 − tan φ2)
 * Condensadores (U = tensión de línea, ω = 2πf):
 *   triángulo: C = Qc/(3·ω·U²) por fase ; estrella: C = Qc/(ω·U²) por fase ; monofásico: C = Qc/(ω·U²)
 */

export const esquemaReactiva = z.object({
  sistema: sistema.default('trifasico'),
  U: positivo('Tensión U').default(400),
  f: positivo('Frecuencia').default(50),
  P: positivo('Potencia activa P'),
  cosPhi1: factorPotencia('cos φ inicial'),
  cosPhi2: factorPotencia('cos φ objetivo').default(0.95),
  conexion: z.enum(['triangulo', 'estrella']).default('triangulo'),
}).refine((d) => d.cosPhi2 > d.cosPhi1, { error: 'El cos φ objetivo debe ser mayor que el inicial', path: ['cosPhi2'] });

export type EntradaReactiva = z.input<typeof esquemaReactiva>;
export interface SalidaReactiva {
  Qc: number;
  Q1: number;
  Q2: number;
  bateria?: number;
  cosPhiReal: number;
  C: number;
  Ic: number;
  I1: number;
  I2: number;
}

export function calcularReactiva(entrada: EntradaReactiva): Resultado<SalidaReactiva> {
  const d = exigir(esquemaReactiva, entrada);
  const t = new Traza();
  t.norma('Triángulo de potencias');
  const tan1 = Math.tan(Math.acos(d.cosPhi1));
  const tan2 = Math.tan(Math.acos(d.cosPhi2));
  t.paso({ id: 'tan1', titulo: 'tan φ inicial', simbolo: '\\tan\\varphi_1', formula: '\\tan(\\arccos(\\cos\\varphi_1))', sustitucion: `\\tan(\\arccos ${tex(d.cosPhi1)})`, valor: tan1, unidad: '' });
  t.paso({ id: 'tan2', titulo: 'tan φ objetivo', simbolo: '\\tan\\varphi_2', formula: '\\tan(\\arccos(\\cos\\varphi_2))', sustitucion: `\\tan(\\arccos ${tex(d.cosPhi2)})`, valor: tan2, unidad: '' });
  const Q1 = d.P * tan1;
  const Q2 = d.P * tan2;
  const Qc = t.paso({ id: 'Qc', titulo: 'Potencia reactiva a compensar', simbolo: 'Q_c', formula: 'P\\cdot(\\tan\\varphi_1-\\tan\\varphi_2)',
    sustitucion: `${texMiles(d.P)}\\cdot(${tex(tan1, 4)}-${tex(tan2, 4)})`, valor: d.P * (tan1 - tan2), unidad: 'var' });

  t.usarTabla(BATERIAS_COMERCIALES);
  const kvar = normalizadoSuperior(BATERIAS_COMERCIALES.datos, Qc / 1000);
  let Qinst = Qc;
  if (kvar !== undefined) {
    Qinst = t.paso({ id: 'bateria', titulo: 'Batería comercial (escalón superior)', simbolo: 'Q_{bat}', formula: '', valor: kvar * 1000, unidad: 'var',
      referencia: referenciaDe(BATERIAS_COMERCIALES) });
  } else {
    t.aviso('info', 'La potencia supera la serie comercial cargada: componga la batería con varios escalones.');
  }
  const cosReal = t.paso({ id: 'cosReal', titulo: 'cos φ resultante con la batería', simbolo: "\\cos\\varphi_2'", formula: 'P/\\sqrt{P^2+(Q_1-Q_{bat})^2}',
    sustitucion: `${texMiles(d.P)}/\\sqrt{${texMiles(d.P)}^2+(${texMiles(Q1)}-${texMiles(Qinst)})^2}`, valor: d.P / Math.hypot(d.P, Q1 - Qinst), unidad: '' });
  if (Qinst > Q1) t.aviso('advertencia', 'La batería sobrecompensa la instalación (carga capacitiva). Considere una batería automática por escalones.');

  const w = 2 * Math.PI * d.f;
  const tri = d.sistema === 'trifasico';
  let C: number;
  if (!tri) {
    C = t.paso({ id: 'C', titulo: 'Capacidad del condensador', simbolo: 'C', formula: 'Q_c/(\\omega\\cdot U^2)', sustitucion: `${texMiles(Qc)}/(2\\pi\\cdot ${tex(d.f)}\\cdot ${tex(d.U)}^2)`, valor: Qc / (w * d.U ** 2), unidad: 'F' });
  } else if (d.conexion === 'triangulo') {
    C = t.paso({ id: 'C', titulo: 'Capacidad por fase (triángulo)', simbolo: 'C_\\Delta', formula: 'Q_c/(3\\cdot\\omega\\cdot U^2)', sustitucion: `${texMiles(Qc)}/(3\\cdot 2\\pi\\cdot ${tex(d.f)}\\cdot ${tex(d.U)}^2)`, valor: Qc / (3 * w * d.U ** 2), unidad: 'F' });
  } else {
    C = t.paso({ id: 'C', titulo: 'Capacidad por fase (estrella)', simbolo: 'C_Y', formula: 'Q_c/(\\omega\\cdot U^2)', sustitucion: `${texMiles(Qc)}/(2\\pi\\cdot ${tex(d.f)}\\cdot ${tex(d.U)}^2)`, valor: Qc / (w * d.U ** 2), unidad: 'F' });
  }
  const k = tri ? Math.sqrt(3) : 1;
  const kTex = tri ? '\\sqrt{3}\\cdot ' : '';
  const Ic = t.paso({ id: 'Ic', titulo: 'Intensidad de línea de la batería', simbolo: 'I_c', formula: `Q_c/(${kTex}U)`, sustitucion: `${texMiles(Qc)}/(${kTex}${tex(d.U)})`, valor: Qc / (k * d.U), unidad: 'A' });
  const I1 = t.paso({ id: 'I1', titulo: 'Intensidad antes de compensar', simbolo: 'I_1', formula: `P/(${kTex}U\\cos\\varphi_1)`, sustitucion: `${texMiles(d.P)}/(${kTex}${tex(d.U)}\\cdot ${tex(d.cosPhi1)})`, valor: d.P / (k * d.U * d.cosPhi1), unidad: 'A' });
  const I2 = t.paso({ id: 'I2', titulo: 'Intensidad después de compensar', simbolo: 'I_2', formula: `P/(${kTex}U\\cos\\varphi_2)`, sustitucion: `${texMiles(d.P)}/(${kTex}${tex(d.U)}\\cdot ${tex(d.cosPhi2)})`, valor: d.P / (k * d.U * d.cosPhi2), unidad: 'A' });
  t.paso({ id: 'ahorro', titulo: 'Reducción de pérdidas Joule en la línea', simbolo: '\\Delta p', formula: '1-(I_2/I_1)^2', sustitucion: `1-(${tex(I2)}/${tex(I1)})^2`, valor: (1 - (I2 / I1) ** 2) * 100, unidad: '%' });

  t.usarTabla(UMBRAL_REACTIVA);
  t.comprobar({ id: 'umbral', descripcion: 'cos φ resultante fuera de la zona de facturación de reactiva', expresion: "\\cos\\varphi_2' \\ge 0{,}95",
    valor: cosReal, operador: '>=', limite: UMBRAL_REACTIVA.datos.cosPhi, unidad: '', referencia: referenciaDe(UMBRAL_REACTIVA) });

  return t.resultado({ Qc, Q1, Q2, ...(kvar !== undefined ? { bateria: kvar * 1000 } : {}), cosPhiReal: cosReal, C, Ic, I1, I2 });
}

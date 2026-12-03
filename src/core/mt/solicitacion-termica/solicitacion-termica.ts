import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, material, positivo } from '../../comun/validacion';
import { BETA_MATERIAL, DENSIDAD_CC_MT, PANTALLA_MT, TEMPERATURAS_MT } from '../../../data/normativa/mt/itc-lat-06';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO MT-4 — Solicitación térmica en cortocircuito (ITC-LAT 06 ap. 6.2 y 6.3).
 * Conductor: Icc,adm = K·S/√t (K = densidad a 1 s, tablas 25/26), con corrección por temperatura inicial
 *   k_θ = √( ln((θcc+β)/(θi+β)) / ln((θcc+β)/(θs+β)) ).
 * Pantalla (adiabático, IEC 60949): Icc,adm = K·√ln((θf+β)/(θi+β))·S/√t ; mínimo 1 000 A durante 1 s.
 */

export const esquemaSolicitacion = z.object({
  material: material.default('Al'),
  aislamiento: z.enum(['XLPE', 'EPR', 'HEPR']).default('HEPR'),
  /** HEPR de Uo/U ≤ 18/30 kV (105 °C). */
  seccion: positivo('Sección del conductor'),
  t: positivo('Duración del cortocircuito').refine((x) => x <= 5, { error: 'La fórmula adiabática solo es válida hasta 5 s' }),
  Icc: positivo('Intensidad de cortocircuito').optional(),
  thetaInicial: z.number().optional(),
  pantalla: z.object({
    material: material.default('Cu'),
    seccion: positivo('Sección de la pantalla'),
    Icc: positivo('Intensidad de defecto por la pantalla').optional(),
    thetaInicial: z.number().default(70),
    thetaFinal: z.number().default(180),
  }).optional(),
});

export type EntradaSolicitacion = z.input<typeof esquemaSolicitacion>;
export interface SalidaSolicitacion { K: number; IccConductor: number; IccPantalla?: number; seccionMinima?: number }

export function calcularSolicitacion(entrada: EntradaSolicitacion): Resultado<SalidaSolicitacion> {
  const d = exigir(esquemaSolicitacion, entrada);
  const t = new Traza();
  t.usarTabla(DENSIDAD_CC_MT);
  t.usarTabla(TEMPERATURAS_MT);
  const tipo = d.aislamiento === 'HEPR' ? 'HEPR' : 'seco';
  const K1 = DENSIDAD_CC_MT.datos[d.material][tipo].densidades[1]!;
  const temps = TEMPERATURAS_MT.datos[d.aislamiento];
  if (d.t < 0.1 || d.t > 3) t.aviso('info', 'Duración fuera del rango tabulado (0,1 a 3 s): se aplica I = K·S/√t.', referenciaDe(DENSIDAD_CC_MT));

  let K = t.paso({ id: 'K', titulo: `Densidad de cortocircuito a 1 s (${d.material}, ${d.aislamiento})`, simbolo: 'K', formula: '',
    valor: K1, unidad: 'A/mm²', referencia: referenciaDe(DENSIDAD_CC_MT), nota: `θs = ${temps.servicio} °C → θcc = ${temps.cortocircuito} °C` });

  if (d.thetaInicial !== undefined && d.thetaInicial !== temps.servicio) {
    t.usarTabla(BETA_MATERIAL);
    const b = BETA_MATERIAL.datos[d.material];
    const k = Math.sqrt(Math.log((temps.cortocircuito + b) / (d.thetaInicial + b)) / Math.log((temps.cortocircuito + b) / (temps.servicio + b)));
    t.paso({ id: 'ktheta', titulo: `Corrección por temperatura inicial ${formatear(d.thetaInicial)} °C`, simbolo: 'k_\\theta',
      formula: '\\sqrt{\\dfrac{\\ln\\frac{\\theta_{cc}+\\beta}{\\theta_i+\\beta}}{\\ln\\frac{\\theta_{cc}+\\beta}{\\theta_s+\\beta}}}',
      sustitucion: `\\sqrt{\\dfrac{\\ln\\frac{${temps.cortocircuito}+${b}}{${tex(d.thetaInicial)}+${b}}}{\\ln\\frac{${temps.cortocircuito}+${b}}{${temps.servicio}+${b}}}}`,
      valor: k, unidad: '', referencia: 'ITC-LAT 06 ap. 6.2' });
    K = t.paso({ id: 'Kc', titulo: 'Densidad corregida', simbolo: "K'", formula: 'K\\cdot k_\\theta', sustitucion: `${tex(K1)}\\cdot ${tex(k, 4)}`, valor: K1 * k, unidad: 'A/mm²' });
  }

  const Iadm = t.paso({ id: 'Iadm', titulo: 'Intensidad de cortocircuito admisible en el conductor', simbolo: 'I_{cc,adm}', formula: 'K\\cdot S/\\sqrt{t}',
    sustitucion: `${tex(K)}\\cdot ${tex(d.seccion)}/\\sqrt{${tex(d.t)}}`, valor: (K * d.seccion) / Math.sqrt(d.t), unidad: 'A', referencia: 'ITC-LAT 06 ap. 6.2' });

  let seccionMinima: number | undefined;
  if (d.Icc !== undefined) {
    seccionMinima = t.paso({ id: 'Smin', titulo: 'Sección mínima por cortocircuito', simbolo: 'S_{min}', formula: 'I_{cc}\\cdot\\sqrt{t}/K',
      sustitucion: `${tex(d.Icc)}\\cdot\\sqrt{${tex(d.t)}}/${tex(K)}`, valor: (d.Icc * Math.sqrt(d.t)) / K, unidad: 'mm²' });
    t.comprobar({ id: 'conductor', descripcion: 'El conductor soporta el cortocircuito', expresion: 'I_{cc} \\le I_{cc,adm}',
      valor: d.Icc, operador: '<=', limite: Iadm, unidad: 'A', referencia: 'ITC-LAT 06 ap. 6.2 y 7.1.1' });
  }

  let IccPantalla: number | undefined;
  if (d.pantalla) {
    const p = d.pantalla;
    t.usarTabla(PANTALLA_MT);
    const Km = PANTALLA_MT.datos.K[p.material];
    const b = PANTALLA_MT.datos.beta[p.material];
    const Kp = t.paso({ id: 'Kp', titulo: `Coeficiente de la pantalla de ${p.material} (${formatear(p.thetaInicial)} → ${formatear(p.thetaFinal)} °C)`, simbolo: 'K_p',
      formula: 'K_m\\sqrt{\\ln\\frac{\\theta_f+\\beta}{\\theta_i+\\beta}}', sustitucion: `${Km}\\sqrt{\\ln\\frac{${tex(p.thetaFinal)}+${tex(b)}}{${tex(p.thetaInicial)}+${tex(b)}}}`,
      valor: Km * Math.sqrt(Math.log((p.thetaFinal + b) / (p.thetaInicial + b))), unidad: 'A·s^0,5/mm²', referencia: referenciaDe(PANTALLA_MT) });
    IccPantalla = t.paso({ id: 'Ip', titulo: 'Intensidad admisible en la pantalla', simbolo: 'I_{p,adm}', formula: 'K_p\\cdot S_p/\\sqrt{t}',
      sustitucion: `${tex(Kp)}\\cdot ${tex(p.seccion)}/\\sqrt{${tex(d.t)}}`, valor: (Kp * p.seccion) / Math.sqrt(d.t), unidad: 'A' });
    t.comprobar({ id: 'pantalla1000', descripcion: 'Pantalla dimensionada para 1 000 A durante 1 s', expresion: 'K_p\\cdot S_p \\ge 1\\,000',
      valor: Kp * p.seccion, operador: '>=', limite: PANTALLA_MT.datos.minimoA1s, unidad: 'A', referencia: 'ITC-LAT 06 ap. 6.3' });
    if (p.Icc !== undefined) {
      t.comprobar({ id: 'pantalla', descripcion: 'La pantalla soporta la corriente de defecto', expresion: 'I_{d} \\le I_{p,adm}',
        valor: p.Icc, operador: '<=', limite: IccPantalla, unidad: 'A', referencia: 'ITC-LAT 06 ap. 6.3 / UNE 21192' });
    }
    t.aviso('info', 'El cálculo de la pantalla es adiabático; la UNE 21192 (no adiabático) da valores algo mayores. El fabricante puede aportar el valor exacto.');
  }

  return t.resultado({ K, IccConductor: Iadm, ...(IccPantalla !== undefined ? { IccPantalla } : {}), ...(seccionMinima !== undefined ? { seccionMinima } : {}) });
}

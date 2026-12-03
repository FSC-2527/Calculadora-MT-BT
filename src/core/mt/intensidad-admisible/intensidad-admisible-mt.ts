import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, material, positivo } from '../../comun/validacion';
import { interpolar } from '../../comun/tablas';
import {
  FACTOR_AGRUPAMIENTO_MT, FACTOR_PROFUNDIDAD_MT, FACTOR_RESISTIVIDAD_MT, FACTOR_TEMP_AIRE_MT, FACTOR_TEMP_TERRENO_MT,
  IZ_ITC_LAT_06, TEMPERATURAS_MT, type AislamientoMT, type InstalacionMT, FACTOR_AGRUPAMIENTO_AIRE_MT, DISPOSICIONES_AIRE_MT, factorAgrupamientoAire, type DisposicionAireMT } from '../../../data/normativa/mt/itc-lat-06';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO MT-1 — Intensidad admisible de cables MT hasta 18/30 kV (ITC-LAT 06 ap. 6.1).
 * Iz = Iz,tabla · Ft · Fρ · Fg · Fh · Fadic
 */

export const AISLAMIENTOS_MT = ['XLPE', 'EPR', 'HEPR'] as const;
export const INSTALACIONES_MT = ['enterrado', 'tubo', 'aire'] as const;
export const ETIQUETAS_INSTALACION_MT: Record<InstalacionMT, string> = {
  enterrado: 'Terna directamente enterrada (tabla 6)',
  tubo: 'Terna bajo tubo enterrado de gran longitud (tabla 12)',
  aire: 'Terna al aire, en contacto (tabla 13)',
};

export const esquemaIntensidadMT = z.object({
  material: material.default('Al'),
  aislamiento: z.enum(AISLAMIENTOS_MT).default('HEPR'),
  instalacion: z.enum(INSTALACIONES_MT).default('enterrado'),
  seccion: positivo('Sección'),
  /** Uo/U > 18/30 kV no está cubierto; HEPR ≤ 18/30 → 105 °C. */
  temperatura: z.number({ error: 'Temperatura: debe ser un número' }).min(-10).max(60).default(25),
  resistividadTermica: positivo('Resistividad térmica').default(1.5),
  profundidad: positivo('Profundidad').default(1),
  ternas: z.number().int().min(1, { error: 'Nº de ternas mínimo 1' }).default(1),
  separacion: z.number().min(0).default(0),
  /** Disposición al aire agrupada (tablas 15 a 24). */
  disposicionAire: z.enum(DISPOSICIONES_AIRE_MT).optional(),
  bandejas: z.number().int().min(1, { error: 'Nº de bandejas mínimo 1' }).default(1),
  factorAdicional: positivo('Factor adicional').default(1),
  /** Intensidad de servicio para comprobar (opcional). */
  Ib: positivo('Intensidad de servicio').optional(),
});

export type EntradaIntensidadMT = z.input<typeof esquemaIntensidadMT>;
export interface SalidaIntensidadMT { IzTabla: number; factorTotal: number; Iz: number; thetaServicio: number }

/** Factor por temperatura: tabla interpolada; fuera de tabla F = √((θs − θ)/(θs − θref)). */
function factorTemperatura(tabla: Record<number, number>, thetaS: number, theta: number, ref: number): { valor: number; formula: boolean } {
  const ks = Object.keys(tabla).map(Number);
  if (theta >= Math.min(...ks) && theta <= Math.max(...ks)) return { valor: interpolar(tabla, theta).valor, formula: false };
  return { valor: Math.sqrt((thetaS - theta) / (thetaS - ref)), formula: true };
}

export function calcularIntensidadMT(entrada: EntradaIntensidadMT): Resultado<SalidaIntensidadMT> {
  const d = exigir(esquemaIntensidadMT, entrada);
  const t = new Traza();
  const ais = d.aislamiento as AislamientoMT;
  const inst = d.instalacion as InstalacionMT;

  t.usarTabla(TEMPERATURAS_MT);
  const thetaS = TEMPERATURAS_MT.datos[ais].servicio;
  t.usarTabla(IZ_ITC_LAT_06);
  const fila = IZ_ITC_LAT_06.datos[inst][d.seccion];
  if (!fila) throw new Error(`Sección no tabulada en la ITC-LAT 06: ${Object.keys(IZ_ITC_LAT_06.datos[inst]).join(', ')} mm²`);
  const ref = `ITC-LAT 06, tabla ${inst === 'enterrado' ? 6 : inst === 'tubo' ? 12 : 13}`;
  const Iz0 = t.paso({ id: 'Iz0', titulo: `Intensidad admisible de tabla (${d.material}, ${ais}, ${formatear(d.seccion)} mm²)`, simbolo: 'I_{z,0}', formula: '',
    valor: fila[ais][d.material], unidad: 'A', referencia: ref, nota: ETIQUETAS_INSTALACION_MT[inst] });

  const factores: { s: string; v: number }[] = [];
  const enterrada = inst !== 'aire';

  // Temperatura
  if (enterrada) {
    t.usarTabla(FACTOR_TEMP_TERRENO_MT);
    const f = factorTemperatura(FACTOR_TEMP_TERRENO_MT.datos[thetaS]!, thetaS, d.temperatura, 25);
    factores.push({ s: 'F_t', v: t.paso({ id: 'Ft', titulo: `Temperatura del terreno ${formatear(d.temperatura)} °C`, simbolo: 'F_t',
      formula: f.formula ? '\\sqrt{(\\theta_s-\\theta_t)/(\\theta_s-25)}' : '\\text{tabla 7}',
      ...(f.formula ? { sustitucion: `\\sqrt{(${thetaS}-${tex(d.temperatura)})/(${thetaS}-25)}` } : {}), valor: f.valor, unidad: '', referencia: referenciaDe(FACTOR_TEMP_TERRENO_MT) }) });
  } else {
    t.usarTabla(FACTOR_TEMP_AIRE_MT);
    const f = factorTemperatura(FACTOR_TEMP_AIRE_MT.datos[thetaS]!, thetaS, d.temperatura, 40);
    factores.push({ s: 'F_t', v: t.paso({ id: 'Ft', titulo: `Temperatura del aire ${formatear(d.temperatura)} °C`, simbolo: 'F_t',
      formula: f.formula ? '\\sqrt{(\\theta_s-\\theta_a)/(\\theta_s-40)}' : '\\text{tabla 14}',
      ...(f.formula ? { sustitucion: `\\sqrt{(${thetaS}-${tex(d.temperatura)})/(${thetaS}-40)}` } : {}), valor: f.valor, unidad: '', referencia: referenciaDe(FACTOR_TEMP_AIRE_MT) }) });
  }

  if (enterrada) {
    // Resistividad térmica
    t.usarTabla(FACTOR_RESISTIVIDAD_MT);
    const tablaR = FACTOR_RESISTIVIDAD_MT.datos[inst === 'tubo' ? 'tubo' : 'enterrado'][d.seccion]!;
    const cR = interpolar(tablaR, d.resistividadTermica);
    if (cR.fueraDeRango) t.aviso('advertencia', 'Resistividad térmica fuera de la tabla 8 (0,8 a 3 K·m/W): se toma el extremo.', referenciaDe(FACTOR_RESISTIVIDAD_MT));
    factores.push({ s: 'F_\\rho', v: t.paso({ id: 'Fr', titulo: `Resistividad térmica ${formatear(d.resistividadTermica)} K·m/W`, simbolo: 'F_\\rho', formula: '\\text{tabla 8}',
      valor: cR.valor, unidad: '', referencia: referenciaDe(FACTOR_RESISTIVIDAD_MT), ...(cR.interpolado ? { nota: 'Interpolado' } : {}) }) });

    // Profundidad
    t.usarTabla(FACTOR_PROFUNDIDAD_MT);
    const col = (inst === 'tubo' ? 2 : 0) + (d.seccion > 185 ? 1 : 0);
    const tablaH = Object.fromEntries(Object.entries(FACTOR_PROFUNDIDAD_MT.datos).map(([k, v]) => [k, v[col]!]));
    const cH = interpolar(tablaH, d.profundidad);
    if (cH.fueraDeRango) t.aviso('advertencia', 'Profundidad fuera de la tabla 11 (0,5 a 3 m): se toma el extremo.', referenciaDe(FACTOR_PROFUNDIDAD_MT));
    factores.push({ s: 'F_h', v: t.paso({ id: 'Fh', titulo: `Profundidad ${formatear(d.profundidad)} m`, simbolo: 'F_h', formula: '\\text{tabla 11}',
      valor: cH.valor, unidad: '', referencia: referenciaDe(FACTOR_PROFUNDIDAD_MT) }) });

    // Agrupamiento
    if (d.ternas > 1) {
      t.usarTabla(FACTOR_AGRUPAMIENTO_MT);
      const tablaG = FACTOR_AGRUPAMIENTO_MT.datos[inst === 'tubo' ? 'tubo' : 'enterrado'];
      const seps = Object.keys(tablaG).map(Number).sort((a, b) => a - b);
      const sep = [...seps].reverse().find((s) => s <= d.separacion + 1e-9) ?? 0;
      const filaG = tablaG[sep]!;
      const n = Math.min(d.ternas, 10);
      let fg = filaG[n];
      if (fg === undefined) {
        // separación grande sin dato para tantos ternos: usar la separación inferior con dato
        const alt = [...seps].reverse().find((s) => s <= sep && tablaG[s]![n] !== undefined)!;
        fg = tablaG[alt]![n]!;
        t.aviso('info', `Sin valor tabulado para ${n} ternos a ${formatear(sep)} m: se toma el de ${formatear(alt)} m.`, referenciaDe(FACTOR_AGRUPAMIENTO_MT));
      }
      if (d.ternas > 10) t.aviso('advertencia', 'Más de 10 ternos: se aplica el factor de 10 ternos; justificar con la UNE 21144.', referenciaDe(FACTOR_AGRUPAMIENTO_MT));
      if (sep !== d.separacion) t.aviso('info', `Separación no tabulada: se toma la inferior (${formatear(sep)} m), del lado de la seguridad.`);
      factores.push({ s: 'F_g', v: t.paso({ id: 'Fg', titulo: `Agrupamiento: ${d.ternas} ternos separados ${formatear(d.separacion)} m`, simbolo: 'F_g', formula: '\\text{tabla 10}',
        valor: fg, unidad: '', referencia: referenciaDe(FACTOR_AGRUPAMIENTO_MT) }) });
    }
  } else if (d.disposicionAire) {
    t.usarTabla(FACTOR_AGRUPAMIENTO_AIRE_MT);
    const tab = FACTOR_AGRUPAMIENTO_AIRE_MT.datos[d.disposicionAire as DisposicionAireMT];
    const r = factorAgrupamientoAire(tab, d.ternas, d.bandejas);
    const refT = `ITC-LAT 06 tabla ${tab.tabla}`;
    if (r.ternosTabla !== d.ternas || (tab.bandejas && r.bandejasTabla !== d.bandejas)) {
      t.aviso(r.extrapolado ? 'advertencia' : 'info', r.extrapolado
        ? `Fuera del rango de la tabla ${tab.tabla}: se aplica el último valor tabulado; justificar con la UNE 21144.`
        : `Valor no tabulado: se toma el de ${r.ternosTabla} cables/ternos${tab.bandejas ? ` y ${r.bandejasTabla} bandeja(s)` : ''} (más desfavorable).`, refT);
    }
    factores.push({ s: 'F_g', v: t.paso({ id: 'Fg', titulo: `Agrupamiento al aire: ${tab.descripcion} · ${d.ternas} cable(s)/terno(s)${tab.bandejas ? `, ${d.bandejas} bandeja(s)` : ''}`,
      simbolo: 'F_g', formula: `\text{tabla ${tab.tabla}}`, valor: r.factor, unidad: '', referencia: refT }) });
  } else if (d.ternas > 1) {
    t.aviso('advertencia', 'Agrupamiento al aire: seleccione la disposición (tablas 15 a 24 de la ITC-LAT 06) para aplicar el factor.', 'ITC-LAT 06 tablas 15-24');
  }

  if (d.factorAdicional !== 1) {
    factores.push({ s: 'F_{ad}', v: t.paso({ id: 'Fad', titulo: 'Factor adicional (usuario)', simbolo: 'F_{ad}', formula: '', valor: d.factorAdicional, unidad: '' }) });
  }

  const ftot = factores.reduce((p, f) => p * f.v, 1);
  t.paso({ id: 'F', titulo: 'Factor de corrección total', simbolo: 'F', formula: factores.map((f) => f.s).join('\\cdot ') || '1',
    sustitucion: factores.map((f) => tex(f.v, 3)).join('\\cdot ') || '1', valor: ftot, unidad: '' });
  const Iz = t.paso({ id: 'Iz', titulo: 'Intensidad máxima admisible corregida', simbolo: 'I_z', formula: 'I_{z,0}\\cdot F',
    sustitucion: `${tex(Iz0)}\\cdot ${tex(ftot, 3)}`, valor: Iz0 * ftot, unidad: 'A', referencia: 'ITC-LAT 06 ap. 6.1' });

  if (d.Ib !== undefined) {
    t.comprobar({ id: 'IbIz', descripcion: 'Intensidad de servicio no superior a la admisible', expresion: 'I_b \\le I_z',
      valor: d.Ib, operador: '<=', limite: Iz, unidad: 'A', referencia: 'ITC-LAT 06 ap. 6.1' });
  }
  return t.resultado({ IzTabla: Iz0, factorTotal: ftot, Iz, thetaServicio: thetaS });
}

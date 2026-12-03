import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, factorPotencia, noNegativo, positivo, sistema } from '../../comun/validacion';
import { esquemaFactores, factoresDesdeDatos, izTabla, seccionesTabuladas, tablaIzUsada } from '../intensidad-admisible/intensidad-admisible';
import { caidaDesdeDatos, esquemaCaidaTension, TRAMOS, type DatosCaidaTension } from '../caida-tension/caida-tension';
import { LIMITES_CAIDA_TENSION, type TramoInstalacion } from '../../../data/normativa/bt/caida-tension';
import { REACTANCIA_BT_DEFECTO } from '../../../data/normativa/comun/conductores';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO BT-2 — Sección de conductores.
 *
 * Devuelve la sección normalizada mínima que cumple simultáneamente:
 *  1. Criterio térmico: Iz = Iz0·K·n ≥ max(Ib, In)        (ITC-BT-19, UNE-HD 60364-5-52)
 *  2. Criterio de caída de tensión: ΔU ≤ ΔUmax            (ITC-BT-14/15/19)
 *  3. Sección mínima reglamentaria del tramo, si existe.
 */

export const esquemaSeccion = esquemaFactores
  .omit({ conductoresCargados: true })
  .extend({
    sistema,
    U: positivo('Tensión U'),
    Ib: positivo('Intensidad de diseño Ib').optional(),
    P: positivo('Potencia P').optional(),
    cosPhi: factorPotencia(),
    L: positivo('Longitud L'),
    /** Intensidad asignada de la protección; si se indica, se exige Iz ≥ In. */
    In: positivo('Intensidad asignada In').optional(),
    conductoresParalelo: z.number().int().min(1).max(12).default(1),
    clase: z.enum(['clase2', 'clase5']).default('clase2'),
    reactancia: noNegativo('Reactancia X').default(REACTANCIA_BT_DEFECTO.datos.ohmPorKm),
    tramo: z.enum(TRAMOS as [TramoInstalacion, ...TramoInstalacion[]]).optional(),
    limitePct: positivo('Límite de caída de tensión').optional(),
    caidaPreviaPct: noNegativo('Caída previa').default(0),
    /** Temperatura para R en la caída de tensión: máxima de servicio o estimada según carga. */
    temperaturaCaida: z.enum(['maxima', 'estimada']).default('maxima'),
    seccionMinima: positivo('Sección mínima').optional(),
  })
  .superRefine((d, ctx) => {
    if ((d.Ib === undefined) === (d.P === undefined)) {
      ctx.addIssue({ code: 'custom', path: ['Ib'], message: 'Indique la intensidad Ib o la potencia P (sólo una)' });
    }
    if (d.In !== undefined && d.Ib !== undefined && d.In < d.Ib) {
      ctx.addIssue({ code: 'custom', path: ['In'], message: 'In debe ser ≥ Ib' });
    }
    if (d.tramo === undefined && d.limitePct === undefined) {
      ctx.addIssue({ code: 'custom', path: ['tramo'], message: 'Indique el tramo de la instalación o un límite de caída de tensión' });
    }
  });

export type EntradaSeccion = z.input<typeof esquemaSeccion>;

export interface FilaEvaluacion {
  seccion: number;
  iz: number;
  cumpleTermico: boolean;
  deltaUPct: number;
  deltaUComparadaPct: number;
  cumpleCaida: boolean;
}

export interface SalidaSeccion {
  Ib: number;
  /** Sección mínima por criterio térmico (mm²), null si ninguna tabulada cumple. */
  seccionTermica: number | null;
  /** Sección mínima por caída de tensión (mm²), null si ninguna tabulada cumple. */
  seccionCaida: number | null;
  /** Sección elegida (mm²), null si no hay solución con las secciones tabuladas. */
  seccion: number | null;
  iz: number | null;
  deltaUPct: number | null;
  deltaUAcumuladaPct: number | null;
  limitePct: number;
  factorK: number;
  evaluacion: FilaEvaluacion[];
}

export function calcularSeccion(entrada: EntradaSeccion): Resultado<SalidaSeccion> {
  const d = exigir(esquemaSeccion, entrada);
  const t = new Traza();
  const tri = d.sistema === 'trifasico';
  const cargados = tri ? 3 : 2;
  const n = d.conductoresParalelo;

  // 1. Intensidad de diseño
  let Ib = d.Ib;
  if (Ib === undefined) {
    Ib = t.paso({ id: 'Ib', titulo: 'Intensidad de diseño', simbolo: 'I_b',
      formula: tri ? '\\dfrac{P}{\\sqrt{3}\\cdot U\\cdot\\cos\\varphi}' : '\\dfrac{P}{U\\cdot\\cos\\varphi}',
      sustitucion: `\\dfrac{${tex(d.P!)}}{${tri ? '\\sqrt{3}\\cdot ' : ''}${tex(d.U)}\\cdot ${tex(d.cosPhi)}}`,
      valor: d.P! / ((tri ? Math.sqrt(3) : 1) * d.U * d.cosPhi), unidad: 'A' });
  }
  const iRequerida = Math.max(Ib, d.In ?? 0);

  // 2. Factores de corrección (comunes a todas las secciones)
  const factores = t.incorporar(factoresDesdeDatos({ ...d, conductoresCargados: cargados }));
  const K = factores.total;

  // 3. Límite de caída de tensión
  const lt = d.tramo ? LIMITES_CAIDA_TENSION.datos[d.tramo] : undefined;
  const limite = d.limitePct ?? lt!.limitePct;
  const usaAcumulada = (lt?.acumulado ?? true) && d.caidaPreviaPct > 0;
  const smin = Math.max(d.seccionMinima ?? 0, lt?.seccionMinima?.[d.material] ?? 0);

  // 4. Evaluación de todas las secciones tabuladas
  const secciones = seccionesTabuladas(d.material, d.aislamiento, d.metodo, cargados, d.disposicionCable).filter((s) => s >= smin - 1e-9);
  const tabla = tablaIzUsada(d.material, d.aislamiento, d.metodo, cargados);
  if (!tabla || secciones.length === 0) {
    throw new Error(`No hay tablas de intensidad admisible para ${d.material} ${d.aislamiento} con el método ${d.metodo}. `
      + (d.material === 'Al' && d.metodo !== 'enterrado' && d.metodo !== 'galeria' ? 'Las tablas de aluminio al aire de la UNE-HD 60364-5-52 están pendientes de cargar; para redes y LGA use «Al aire en galería ventilada (ITC-BT-07)» o «Enterrado».' : ''));
  }
  t.usarTabla(tabla);

  const datosCaida = (s: number, iz: number): DatosCaidaTension => ({
    sistema: d.sistema, U: d.U, I: Ib, P: undefined, cosPhi: d.cosPhi, L: d.L, material: d.material, seccion: s,
    conductoresParalelo: n, clase: d.clase, reactancia: d.reactancia, resistencia20Manual: undefined,
    temperatura: d.temperaturaCaida === 'maxima'
      ? { modo: 'maxima', aislamiento: d.aislamiento }
      : { modo: 'estimada', aislamiento: d.aislamiento, iz, temperaturaAmbiente: d.temperaturaAmbiente },
    tramo: d.tramo, limitePct: d.limitePct, caidaPreviaPct: d.caidaPreviaPct,
  });

  const evaluacion: FilaEvaluacion[] = secciones.map((s) => {
    const iz = izTabla(d.material, d.aislamiento, d.metodo, cargados, s, d.disposicionCable)! * K * n;
    const c = caidaDesdeDatos(datosCaida(s, iz)).valores;
    const comparada = usaAcumulada ? c.deltaUAcumuladaPct : c.deltaUPct;
    return { seccion: s, iz, cumpleTermico: iz >= iRequerida - 1e-9, deltaUPct: c.deltaUPct, deltaUComparadaPct: comparada, cumpleCaida: comparada <= limite + 1e-9 };
  });

  const sTerm = evaluacion.find((f) => f.cumpleTermico)?.seccion ?? null;
  const sCaida = evaluacion.find((f) => f.cumpleCaida)?.seccion ?? null;
  const elegida = evaluacion.find((f) => f.cumpleTermico && f.cumpleCaida) ?? null;

  const req = d.In !== undefined ? `\\max(I_b, I_n) = ${tex(iRequerida)}\\ \\mathrm{A}` : `I_b = ${tex(Ib)}\\ \\mathrm{A}`;
  if (sTerm !== null) {
    const f = evaluacion.find((e) => e.seccion === sTerm)!;
    t.paso({ id: 'Sterm', titulo: 'Sección mínima por criterio térmico', simbolo: 'S_{term}', formula: `I_{z0}\\cdot K${n > 1 ? '\\cdot n' : ''} \\ge ${d.In !== undefined ? '\\max(I_b,I_n)' : 'I_b'}`,
      sustitucion: `I_z(${tex(sTerm)}) = ${tex(f.iz)}\\ \\mathrm{A} \\ge ${req}`, valor: sTerm, unidad: 'mm²', referencia: referenciaDe(tabla) });
  } else {
    t.aviso('advertencia', `Ninguna sección tabulada alcanza la intensidad requerida (${formatear(iRequerida)} A). Considere conductores en paralelo u otro método de instalación.`);
  }
  if (sCaida !== null) {
    const f = evaluacion.find((e) => e.seccion === sCaida)!;
    t.paso({ id: 'Scaida', titulo: 'Sección mínima por caída de tensión', simbolo: 'S_{\\Delta U}', formula: '\\Delta U \\le \\Delta U_{max}',
      sustitucion: `\\Delta U(${tex(sCaida)}) = ${tex(f.deltaUComparadaPct)}\\,\\% \\le ${tex(limite)}\\,\\%`, valor: sCaida, unidad: 'mm²',
      referencia: lt?.referencia ?? 'Límite fijado por el usuario' });
  } else {
    t.aviso('advertencia', `Ninguna sección tabulada cumple la caída de tensión máxima (${formatear(limite)} %). Reduzca la longitud, aumente la tensión o use conductores en paralelo.`);
  }
  if (smin > 0) {
    t.paso({ id: 'Smin', titulo: 'Sección mínima reglamentaria/impuesta', simbolo: 'S_{min}', formula: '', valor: smin, unidad: 'mm²',
      ...(lt?.seccionMinima ? { referencia: lt.referencia } : {}) });
  }

  let iz: number | null = null;
  let dU: number | null = null;
  let dUac: number | null = null;
  if (elegida) {
    t.paso({ id: 'S', titulo: 'Sección adoptada (mínima que cumple todos los criterios)', simbolo: 'S',
      formula: '\\max(S_{term}, S_{\\Delta U}, S_{min})', valor: elegida.seccion, unidad: 'mm²',
      ...(n > 1 ? { nota: `${n} conductores en paralelo por fase` } : {}) });
    const izElegida = izTabla(d.material, d.aislamiento, d.metodo, cargados, elegida.seccion, d.disposicionCable)!;
    iz = t.paso({ id: 'Iz', titulo: 'Intensidad admisible de la sección adoptada', simbolo: 'I_z',
      formula: `I_{z0}\\cdot K${n > 1 ? '\\cdot n' : ''}`, sustitucion: `${tex(izElegida)}\\cdot ${tex(K, 4)}${n > 1 ? '\\cdot ' + n : ''}`,
      valor: elegida.iz, unidad: 'A', referencia: referenciaDe(tabla) });
    t.comprobar({ id: 'termico', descripcion: 'Criterio térmico', expresion: d.In !== undefined ? 'I_z \\ge \\max(I_b, I_n)' : 'I_z \\ge I_b',
      valor: elegida.iz, operador: '>=', limite: iRequerida, unidad: 'A', referencia: 'ITC-BT-19 ap. 2.2.3' });
    const caida = t.incorporar(caidaDesdeDatos(datosCaida(elegida.seccion, elegida.iz)), 'caida.');
    dU = caida.deltaUPct;
    dUac = caida.deltaUAcumuladaPct;
  } else {
    t.comprobar({ id: 'solucion', descripcion: 'Existe sección tabulada que cumple todos los criterios', expresion: 'S \\le S_{max\\,tabla}',
      valor: Math.max(sTerm ?? Infinity, sCaida ?? Infinity), operador: '<=', limite: secciones[secciones.length - 1]!, unidad: 'mm²',
      referencia: referenciaDe(tabla) });
  }

  return t.resultado({
    Ib, seccionTermica: sTerm, seccionCaida: sCaida, seccion: elegida?.seccion ?? null, iz, deltaUPct: dU,
    deltaUAcumuladaPct: dUac, limitePct: limite, factorK: K, evaluacion,
  });
}

// Reexport del esquema de caída para la UI
export { esquemaCaidaTension };

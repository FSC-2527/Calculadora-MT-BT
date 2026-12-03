import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { aislamiento, enRango, exigir, factorPotencia, material, noNegativo, positivo, sistema } from '../../comun/validacion';
import { referenciaDe } from '../../../data/normativa/esquema';
import { REACTANCIA_BT_DEFECTO, RESISTENCIA_60228, PROPIEDADES_MATERIAL, TEMPERATURAS_AISLAMIENTO } from '../../../data/normativa/comun/conductores';
import { LIMITES_CAIDA_TENSION, type TramoInstalacion } from '../../../data/normativa/bt/caida-tension';
import { alfa20, resistencia20 } from '../conductores/resistencia';

/**
 * MÓDULO BT-3 — Caída de tensión.
 *
 * Trifásico:  ΔU = √3·I·L·(R·cos φ + X·sen φ)
 * Monofásico: ΔU = 2·I·L·(R·cos φ + X·sen φ)
 * R a la temperatura de servicio: Rθ = R20·[1 + α·(θ − 20)]
 * Temperatura estimada (Guía-BT Anexo 2): θ = θ0 + (θmax − θ0)·(I/Iz)²
 */

export const TRAMOS = Object.keys(LIMITES_CAIDA_TENSION.datos) as TramoInstalacion[];

export const esquemaCaidaTension = z
  .object({
    sistema,
    /** Tensión nominal: de línea en trifásico (400 V), fase-neutro en monofásico (230 V). */
    U: positivo('Tensión U'),
    I: positivo('Intensidad I').optional(),
    P: positivo('Potencia P').optional(),
    cosPhi: factorPotencia(),
    L: positivo('Longitud L'),
    material,
    seccion: positivo('Sección'),
    conductoresParalelo: z.number().int().min(1, { error: 'Conductores en paralelo ≥ 1' }).max(12).default(1),
    clase: z.enum(['clase2', 'clase5']).default('clase2'),
    /** Reactancia por conductor (Ω/km). */
    reactancia: noNegativo('Reactancia X').default(REACTANCIA_BT_DEFECTO.datos.ohmPorKm),
    /** Resistencia a 20 °C introducida manualmente (Ω/km); si se omite se usa UNE-EN 60228. */
    resistencia20Manual: positivo('Resistencia R20').optional(),
    temperatura: z
      .discriminatedUnion('modo', [
        z.object({ modo: z.literal('maxima'), aislamiento }),
        z.object({ modo: z.literal('estimada'), aislamiento, iz: positivo('Iz'), temperaturaAmbiente: enRango('Temperatura ambiente', -10, 80, '°C') }),
        z.object({ modo: z.literal('fija'), valor: enRango('Temperatura del conductor', -10, 250, '°C') }),
      ])
      .default({ modo: 'maxima', aislamiento: 'XLPE' }),
    tramo: z.enum(TRAMOS as [TramoInstalacion, ...TramoInstalacion[]]).optional(),
    /** Límite manual (%) si no se indica tramo, o para sustituir el del tramo. */
    limitePct: positivo('Límite de caída de tensión').optional(),
    /** Caída acumulada aguas arriba (%), para límites referidos al origen. */
    caidaPreviaPct: noNegativo('Caída previa').default(0),
  })
  .superRefine((d, ctx) => {
    if ((d.I === undefined) === (d.P === undefined)) {
      ctx.addIssue({ code: 'custom', path: ['I'], message: 'Indique la intensidad I o la potencia P (sólo una)' });
    }
  });

export type EntradaCaidaTension = z.input<typeof esquemaCaidaTension>;
export type DatosCaidaTension = z.output<typeof esquemaCaidaTension>;

export interface SalidaCaidaTension {
  I: number;
  temperatura: number;
  /** Ω/km por conductor */
  r20: number;
  rTheta: number;
  x: number;
  /** Caída de tensión del tramo (V) */
  deltaU: number;
  deltaUPct: number;
  /** Caída acumulada (%) = previa + tramo */
  deltaUAcumuladaPct: number;
  /** Pérdidas de potencia en el tramo (W) */
  perdidas: number;
  limitePct?: number;
}

export function calcularCaidaTension(entrada: EntradaCaidaTension): Resultado<SalidaCaidaTension> {
  return caidaDesdeDatos(exigir(esquemaCaidaTension, entrada));
}

export function caidaDesdeDatos(d: DatosCaidaTension): Resultado<SalidaCaidaTension> {
  const t = new Traza();
  const tri = d.sistema === 'trifasico';
  const k = tri ? Math.sqrt(3) : 2;
  const kTex = tri ? '\\sqrt{3}' : '2';
  const n = d.conductoresParalelo;
  const sen = Math.sqrt(1 - d.cosPhi ** 2);

  // Intensidad
  let I = d.I;
  if (I === undefined) {
    const kp = tri ? Math.sqrt(3) : 1;
    I = t.paso({ id: 'I', titulo: 'Intensidad de cálculo', simbolo: 'I',
      formula: tri ? '\\dfrac{P}{\\sqrt{3}\\cdot U\\cdot\\cos\\varphi}' : '\\dfrac{P}{U\\cdot\\cos\\varphi}',
      sustitucion: `\\dfrac{${tex(d.P!)}}{${tri ? '\\sqrt{3}\\cdot ' : ''}${tex(d.U)}\\cdot ${tex(d.cosPhi)}}`,
      valor: d.P! / (kp * d.U * d.cosPhi), unidad: 'A' });
  }

  // Temperatura del conductor
  let theta: number;
  const tm = d.temperatura;
  if (tm.modo === 'maxima') {
    t.usarTabla(TEMPERATURAS_AISLAMIENTO);
    theta = t.paso({ id: 'theta', titulo: 'Temperatura del conductor (máxima de servicio, conservador)', simbolo: '\\theta',
      formula: '\\theta_{max}', valor: TEMPERATURAS_AISLAMIENTO.datos[tm.aislamiento].servicio, unidad: '°C',
      referencia: referenciaDe(TEMPERATURAS_AISLAMIENTO) });
  } else if (tm.modo === 'estimada') {
    const thMax = TEMPERATURAS_AISLAMIENTO.datos[tm.aislamiento].servicio;
    t.usarTabla(TEMPERATURAS_AISLAMIENTO);
    const ratio = Math.min(1, I / tm.iz);
    theta = t.paso({ id: 'theta', titulo: 'Temperatura estimada del conductor', simbolo: '\\theta',
      formula: '\\theta_0 + (\\theta_{max}-\\theta_0)\\cdot\\left(\\dfrac{I}{I_z}\\right)^2',
      sustitucion: `${tex(tm.temperaturaAmbiente)} + (${thMax}-${tex(tm.temperaturaAmbiente)})\\cdot\\left(\\dfrac{${tex(I)}}{${tex(tm.iz)}}\\right)^2`,
      valor: tm.temperaturaAmbiente + (thMax - tm.temperaturaAmbiente) * ratio ** 2, unidad: '°C',
      referencia: 'Guía Técnica de Aplicación del REBT, Anexo 2' });
    if (I > tm.iz) t.aviso('advertencia', 'La intensidad supera la admisible del cable: se limita θ a la máxima de servicio.');
  } else {
    theta = t.paso({ id: 'theta', titulo: 'Temperatura del conductor (fijada por el usuario)', simbolo: '\\theta', formula: '', valor: tm.valor, unidad: '°C' });
  }

  // Resistencia
  let r20: number;
  if (d.resistencia20Manual !== undefined) {
    r20 = t.paso({ id: 'R20', titulo: 'Resistencia a 20 °C (dato del usuario/fabricante)', simbolo: 'R_{20}', formula: '', valor: d.resistencia20Manual, unidad: 'Ω/km' });
  } else {
    const dr = resistencia20(d.material, d.seccion, d.clase);
    if (dr.origen === 'UNE-EN 60228') t.usarTabla(RESISTENCIA_60228);
    else {
      t.usarTabla(PROPIEDADES_MATERIAL);
      t.aviso('advertencia', `La sección ${d.seccion} mm² no figura en UNE-EN 60228 para ${d.material} ${d.clase}; R20 calculada como ρ20/S.`);
    }
    r20 = t.paso({ id: 'R20', titulo: 'Resistencia del conductor a 20 °C', simbolo: 'R_{20}',
      formula: dr.origen === 'UNE-EN 60228' ? '' : '\\rho_{20}/S',
      sustitucion: `\\text{${d.material}},\\ ${tex(d.seccion)}\\ \\mathrm{mm^2}`, valor: dr.r20, unidad: 'Ω/km',
      referencia: dr.origen === 'UNE-EN 60228' ? referenciaDe(RESISTENCIA_60228) : referenciaDe(PROPIEDADES_MATERIAL) });
  }
  const a = alfa20(d.material);
  const rTheta = t.paso({ id: 'Rtheta', titulo: 'Resistencia a la temperatura de servicio', simbolo: 'R_\\theta',
    formula: 'R_{20}\\cdot[1+\\alpha_{20}\\cdot(\\theta-20)]',
    sustitucion: `${tex(r20)}\\cdot[1+${tex(a, 5)}\\cdot(${tex(theta)}-20)]`, valor: r20 * (1 + a * (theta - 20)), unidad: 'Ω/km',
    referencia: referenciaDe(PROPIEDADES_MATERIAL) });
  t.usarTabla(PROPIEDADES_MATERIAL);
  if (d.resistencia20Manual === undefined && d.reactancia === REACTANCIA_BT_DEFECTO.datos.ohmPorKm) t.usarTabla(REACTANCIA_BT_DEFECTO);
  const x = d.reactancia;
  if (d.seccion >= 120 && x === 0) t.aviso('advertencia', 'Para secciones ≥ 120 mm² la reactancia no es despreciable.');

  // Caída de tensión (R y X por conductor; con n en paralelo se dividen por n)
  const Lkm = d.L / 1000;
  const pTex = n > 1 ? `\\dfrac{1}{${n}}\\cdot ` : '';
  const deltaU = t.paso({ id: 'dU', titulo: 'Caída de tensión', simbolo: '\\Delta U',
    formula: `${kTex}\\cdot I\\cdot L\\cdot ${n > 1 ? '\\dfrac{R_\\theta\\cos\\varphi+X\\sin\\varphi}{n}' : '(R_\\theta\\cos\\varphi+X\\sin\\varphi)'}`,
    sustitucion: `${kTex}\\cdot ${tex(I)}\\cdot ${tex(Lkm, 4)}\\cdot ${pTex}(${tex(rTheta)}\\cdot ${tex(d.cosPhi)}+${tex(x)}\\cdot ${tex(sen)})`,
    valor: (k * I * Lkm * (rTheta * d.cosPhi + x * sen)) / n, unidad: 'V',
    nota: 'L en km, R y X en Ω/km', referencia: tri ? 'ΔU trifásica' : 'ΔU monofásica (ida y vuelta)' });
  const deltaUPct = t.paso({ id: 'dUpct', titulo: 'Caída de tensión porcentual', simbolo: '\\Delta U\\,\\%',
    formula: '100\\cdot\\dfrac{\\Delta U}{U}', sustitucion: `100\\cdot\\dfrac{${tex(deltaU)}}{${tex(d.U)}}`, valor: (100 * deltaU) / d.U, unidad: '%' });
  let acumulada = deltaUPct;
  if (d.caidaPreviaPct > 0) {
    acumulada = t.paso({ id: 'dUacum', titulo: 'Caída de tensión acumulada desde el origen', simbolo: '\\Delta U_{acum}',
      formula: '\\Delta U_{previa}+\\Delta U\\,\\%', sustitucion: `${tex(d.caidaPreviaPct)}+${tex(deltaUPct)}`, valor: d.caidaPreviaPct + deltaUPct, unidad: '%' });
  }

  const nc = tri ? 3 : 2;
  const perdidas = t.paso({ id: 'Pp', titulo: 'Pérdidas de potencia por efecto Joule', simbolo: 'P_p',
    formula: `${nc}\\cdot I^2\\cdot R_\\theta\\cdot L${n > 1 ? '/n' : ''}`,
    sustitucion: `${nc}\\cdot ${tex(I)}^2\\cdot ${tex(rTheta)}\\cdot ${tex(Lkm, 4)}${n > 1 ? '/' + n : ''}`,
    valor: (nc * I * I * rTheta * Lkm) / n, unidad: 'W' });

  // Comprobación con el límite
  let limite: number | undefined = d.limitePct;
  let refLimite = 'Límite fijado por el usuario';
  let acumuladoAplica = d.caidaPreviaPct > 0;
  if (d.tramo) {
    const lt = LIMITES_CAIDA_TENSION.datos[d.tramo];
    t.usarTabla(LIMITES_CAIDA_TENSION);
    if (limite === undefined) {
      limite = lt.limitePct;
      refLimite = lt.referencia;
      acumuladoAplica = lt.acumulado || d.caidaPreviaPct > 0;
    } else {
      t.aviso('info', `Se ha sustituido el límite normativo del tramo (${formatear(lt.limitePct)} %) por el indicado manualmente.`);
    }
    if (lt.verificar && lt.nota) t.aviso('verificar', lt.nota, lt.referencia);
    if (!lt.acumulado && d.caidaPreviaPct > 0) {
      t.aviso('info', `El límite de ${lt.etiqueta} se aplica al propio tramo; la caída previa se suma sólo a efectos informativos.`);
      acumuladoAplica = false;
    }
    if (lt.acumulado && d.caidaPreviaPct === 0) {
      t.aviso('info', 'El límite de la ITC-BT-19 se refiere a la caída desde el origen de la instalación interior: indique la caída acumulada aguas arriba si la hay.');
    }
    const smin = lt.seccionMinima?.[d.material];
    if (smin !== undefined) {
      t.comprobar({ id: 'smin', descripcion: `Sección mínima (${lt.etiqueta})`, expresion: 'S \\ge S_{min}',
        valor: d.seccion, operador: '>=', limite: smin, unidad: 'mm²', referencia: lt.referencia });
    }
  }
  if (limite !== undefined) {
    t.comprobar({ id: 'dU', descripcion: acumuladoAplica ? 'Caída de tensión acumulada' : 'Caída de tensión del tramo',
      expresion: acumuladoAplica ? '\\Delta U_{acum} \\le \\Delta U_{max}' : '\\Delta U\\,\\% \\le \\Delta U_{max}',
      valor: acumuladoAplica ? acumulada : deltaUPct, operador: '<=', limite, unidad: '%', referencia: refLimite });
  }

  return t.resultado({
    I, temperatura: theta, r20, rTheta, x, deltaU, deltaUPct, deltaUAcumuladaPct: acumulada, perdidas,
    ...(limite !== undefined ? { limitePct: limite } : {}),
  });
}

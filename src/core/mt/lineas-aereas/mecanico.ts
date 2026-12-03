import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex, texMiles } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, positivo } from '../../comun/validacion';
import { referenciaDe } from '../../../data/normativa/esquema';
import {
  CONDUCTORES_AEREOS, CRITERIOS_ENDESA_AEREAS, HIPOTESIS_LAT_07, type ConductorAereo, type Zona,
} from '../../../data/normativa/mt/conductores-aereos';

/**
 * MÓDULO MT-8 — Cálculo mecánico de conductores de líneas aéreas (ITC-LAT 07 ap. 3).
 *
 * Catenaria: L = (2T/p)·sh(a·p/2T) ; f = (T/p)·(ch(a·p/2T) − 1)
 * Cambio de condiciones (catenaria exacta, componente horizontal T):
 *   L(T₂,p₂) = L(T₁,p₁)·[1 + α(θ₂ − θ₁) + (T₂ − T₁)/(E·S)]  (forma reversible respecto a L₀)
 * Vano de regulación: a_r = √(Σa³ / Σa) ; flecha de cada vano f_a = f_r·(a/a_r)².
 *
 * Método (proyecto tipo de e-distribución): cada límite (tracción máxima en
 * cada hipótesis de la tabla 4, EDS, CHS) se lleva a una tensión equivalente
 * a 15 °C sin sobrecarga; la menor es la que gobierna y de ella se derivan
 * todos los estados y la tabla de tendido.
 */

const conductorLibre = z.object({
  S: positivo('Sección'), d: positivo('Diámetro'), p: positivo('Peso propio'), E: positivo('Módulo de elasticidad'),
  alfa: positivo('Coeficiente de dilatación'), rotura: positivo('Carga de rotura'), alambre: z.boolean().optional(),
});

const CLAVES = Object.keys(CONDUCTORES_AEREOS.datos) as [string, ...string[]];

export const esquemaMecanico = z.object({
  conductor: z.enum([...CLAVES, 'personalizado'] as [string, ...string[]], { error: 'Conductor: elija uno de la lista' }),
  personalizado: conductorLibre.optional(),
  zona: z.enum(['A', 'B', 'C'], { error: 'Zona: elija A, B o C' }),
  vanos: z.array(positivo('Vano').max(2000, { error: 'Vano: máximo 2000 m' })).min(1, { error: 'Indique al menos un vano' }),
  cs: positivo('Coeficiente de seguridad').default(3),
  eds: positivo('EDS').max(30, { error: 'EDS: máximo 30 %' }).default(15),
  chs: positivo('CHS').max(40, { error: 'CHS: máximo 40 %' }).optional(),
  amortiguadores: z.boolean().default(false),
  categoriaEspecial: z.boolean().default(false),
  hieloViento: z.boolean().default(false),
  tFlecha: z.number({ error: 'Temperatura de flecha máxima: introduzca un número' }).min(15).max(120).optional(),
}).superRefine((d, ctx) => {
  if (d.conductor === 'personalizado' && !d.personalizado) ctx.addIssue({ code: 'custom', path: ['personalizado'], message: 'Faltan los datos del conductor' });
});

export type EntradaMecanico = z.input<typeof esquemaMecanico>;

export interface EstadoMecanico {
  id: string;
  nombre: string;
  /** Temperatura (°C). */
  theta: number;
  /** Carga por unidad de longitud (daN/m). */
  p: number;
  /** Componente horizontal (daN). */
  T: number;
  /** Tracción en el amarre (daN), vano a nivel. */
  Tapoyo: number;
  /** Porcentaje de la rotura (componente horizontal). */
  pct: number;
  /** Coeficiente de seguridad (rotura / tracción en el amarre). */
  cs: number;
  /** Flecha en el vano de regulación (m). */
  flecha: number;
  tipo: 'traccion' | 'flecha' | 'vibraciones' | 'otro';
}

export interface FilaTendido { theta: number; T: number; flechas: number[] }

export interface SalidaMecanico {
  conductor: string;
  ar: number;
  pv: number;
  ph: number | null;
  phv: number | null;
  /** Tensión horizontal a 15 °C sin sobrecarga (EDS). */
  T15: number;
  edsPct: number;
  limitante: string;
  TapoyoMax: number;
  csMin: number;
  flechaMax: number;
  hipotesisFlechaMax: string;
  flechaMaxVanoMayor: number;
  estados: EstadoMecanico[];
  tendido: FilaTendido[];
  vanos: number[];
}

/* ---------- Funciones de la catenaria (puras, exportadas para pruebas) ---------- */

/** sh(u) − u sin cancelación numérica para u pequeño. */
function shMenosU(u: number): number {
  if (Math.abs(u) > 0.1) return Math.sinh(u) - u;
  const u2 = u * u;
  return u * u2 * (1 / 6 + u2 * (1 / 120 + u2 * (1 / 5040 + u2 / 362880)));
}
/** Exceso de longitud de arco sobre la cuerda: L − a = (2T/p)·(sh u − u), u = a·p/2T. */
export const excesoArco = (T: number, p: number, a: number) => (2 * T / p) * shMenosU(a * p / (2 * T));
export const longitudArco = (T: number, p: number, a: number) => a + excesoArco(T, p, a);
/** f = (T/p)·(ch u − 1) = (2T/p)·sh²(u/2). */
export const flechaCatenaria = (T: number, p: number, a: number) => (2 * T / p) * Math.sinh(a * p / (4 * T)) ** 2;
export const traccionApoyo = (T: number, p: number, a: number) => T * Math.cosh(a * p / (2 * T));

/**
 * Ecuación de cambio de condiciones: T₂ (horizontal) a partir del estado 1.
 * Se plantea respecto a la longitud sin tensión a 0 °C, L₀ = L/(1 + αθ + T/ES), para que el
 * cambio sea exactamente reversible; difiere de la forma lineal L₂ = L₁[1 + α(θ₂−θ₁) + (T₂−T₁)/ES]
 * solo en términos de segundo orden (< 10⁻⁵). g(T₂) es decreciente → bisección.
 */
export function cambioCondiciones(a: number, T1: number, p1: number, th1: number, p2: number, th2: number, c: Pick<ConductorAereo, 'E' | 'S' | 'alfa'>): number {
  const ES = c.E * c.S;
  const N1 = 1 + c.alfa * th1 + T1 / ES;
  const D1 = excesoArco(T1, p1, a);
  // L₂ − L₁·N₂/N₁ = Δ₂ − Δ₁·N₂/N₁ − a·(N₂/N₁ − 1)
  const g = (T2: number) => {
    const r1 = (c.alfa * (th2 - th1) + (T2 - T1) / ES) / N1;
    return excesoArco(T2, p2, a) - D1 * (1 + r1) - a * r1;
  };
  let lo = a * p2 / 200;
  let hi = 1e7;
  for (let i = 0; i < 300 && hi - lo > 1e-13 * hi; i++) {
    const m = (lo + hi) / 2;
    if (g(m) > 0) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

/** Componente horizontal cuya tracción en el amarre vale Tl (punto fijo Th = Tl / ch(a·p/2Th)). */
export function horizontalDesdeApoyo(Tl: number, p: number, a: number): number {
  let Th = Tl;
  for (let i = 0; i < 200; i++) {
    const n = Tl / Math.cosh(a * p / (2 * Th));
    if (Math.abs(n - Th) < 1e-10 * Tl) return n;
    Th = n;
  }
  return Th;
}

/** Vano ideal de regulación. */
export const vanoRegulacion = (vanos: number[]) => Math.sqrt(vanos.reduce((s, a) => s + a ** 3, 0) / vanos.reduce((s, a) => s + a, 0));

/** Presión de viento sobre el conductor (daN/m²). */
export function presionViento(d: number, V: number): number {
  const pv = HIPOTESIS_LAT_07.datos.presionViento;
  return (d <= pv.dLimite ? pv.hasta : pv.mayor) * (V / pv.Vref) ** 2;
}

export const TEMPERATURAS_TENDIDO = [-5, 0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50];

export function calcularMecanico(entrada: EntradaMecanico): Resultado<SalidaMecanico> {
  const d = exigir(esquemaMecanico, entrada);
  const t = new Traza();
  const H = HIPOTESIS_LAT_07.datos;
  const refH = referenciaDe(HIPOTESIS_LAT_07);
  t.usarTabla(HIPOTESIS_LAT_07);

  const c: ConductorAereo = d.conductor === 'personalizado'
    ? { nombre: 'Conductor definido por el usuario', designacion: '', ...d.personalizado! }
    : CONDUCTORES_AEREOS.datos[d.conductor]!;
  if (d.conductor !== 'personalizado') t.usarTabla(CONDUCTORES_AEREOS);
  const zona = d.zona as Zona;
  const R = c.rotura;

  /* --- Vano de regulación --- */
  const vanos = d.vanos;
  const ar = vanos.length > 1
    ? t.paso({ id: 'ar', titulo: 'Vano ideal de regulación', simbolo: 'a_r', formula: '\\sqrt{\\dfrac{\\sum a^3}{\\sum a}}',
      sustitucion: `\\sqrt{\\dfrac{${texMiles(vanos.reduce((s, a) => s + a ** 3, 0), 0)}}{${texMiles(vanos.reduce((s, a) => s + a, 0))}}}`,
      valor: vanoRegulacion(vanos), unidad: 'm', referencia: 'ITC-LAT 07 ap. 3.2' })
    : vanos[0]!;
  const aMayor = Math.max(...vanos);

  /* --- Sobrecargas --- */
  const V = d.categoriaEspecial ? H.presionViento.Vespecial : H.presionViento.V;
  const q = t.paso({ id: 'q', titulo: `Presión de viento a ${V} km/h (d ${c.d <= H.presionViento.dLimite ? '≤' : '>'} 16 mm)`,
    simbolo: 'q', formula: `${c.d <= H.presionViento.dLimite ? 60 : 50}\\left(\\dfrac{V}{120}\\right)^2`, sustitucion: `${c.d <= H.presionViento.dLimite ? 60 : 50}\\left(\\dfrac{${V}}{120}\\right)^2`,
    valor: presionViento(c.d, V), unidad: 'daN/m²', referencia: 'ITC-LAT 07 ap. 3.1.2' });
  const pv = t.paso({ id: 'pv', titulo: 'Peso aparente con viento', simbolo: 'p_v', formula: '\\sqrt{p^2 + (q\\cdot d)^2}',
    sustitucion: `\\sqrt{${tex(c.p, 4)}^2 + (${tex(q, 2)}\\cdot ${tex(c.d / 1000, 4)})^2}`, valor: Math.hypot(c.p, q * c.d / 1000), unidad: 'daN/m', referencia: 'ITC-LAT 07 ap. 3.1.2' });

  const k = H.kHielo[zona];
  let ph: number | null = null;
  let phv: number | null = null;
  if (k > 0) {
    const pHielo = t.paso({ id: 'hielo', titulo: `Sobrecarga de hielo (zona ${zona})`, simbolo: 'p_{hielo}', formula: `${tex(k, 2)}\\sqrt{d}`,
      sustitucion: `${tex(k, 2)}\\sqrt{${tex(c.d)}}`, valor: k * Math.sqrt(c.d), unidad: 'daN/m', referencia: 'ITC-LAT 07 ap. 3.1.3' });
    ph = t.paso({ id: 'ph', titulo: 'Peso aparente con hielo', simbolo: 'p_h', formula: 'p + p_{hielo}', sustitucion: `${tex(c.p, 4)} + ${tex(pHielo, 4)}`,
      valor: c.p + pHielo, unidad: 'daN/m', referencia: 'ITC-LAT 07 ap. 3.1.3' });
    if (d.hieloViento) {
      const A = pHielo / H.densidadHielo; // m²
      const D = t.paso({ id: 'Dh', titulo: 'Diámetro con manguito de hielo (densidad 750 daN/m³)', simbolo: 'D', formula: '\\sqrt{d^2 + \\dfrac{4\\,p_{hielo}}{\\pi\\,\\gamma_h}}',
        sustitucion: `\\sqrt{${tex(c.d)}^2 + \\dfrac{4\\cdot ${tex(pHielo, 4)}}{\\pi\\cdot 750}\\cdot 10^6}`, valor: Math.sqrt((c.d / 1000) ** 2 + 4 * A / Math.PI) * 1000, unidad: 'mm',
        referencia: 'ITC-LAT 07 ap. 3.1.3' });
      const qh = presionViento(D, H.presionViento.VhieloViento);
      phv = t.paso({ id: 'phv', titulo: `Peso aparente con hielo y viento a ${H.presionViento.VhieloViento} km/h`, simbolo: 'p_{hv}', formula: '\\sqrt{p_h^2 + (q_{60}\\cdot D)^2}',
        sustitucion: `\\sqrt{${tex(ph, 4)}^2 + (${tex(qh, 2)}\\cdot ${tex(D / 1000, 4)})^2}`, valor: Math.hypot(ph, qh * D / 1000), unidad: 'daN/m', referencia: 'ITC-LAT 07 ap. 3.1.3 y tabla 4' });
      t.aviso('verificar', 'Hielo + viento: la presión de viento se elige con el diámetro del conductor con manguito de hielo (D ≤ 16 mm → 60 daN/m²). Contrastar el criterio con el proyecto.', refH);
    }
  } else if (d.hieloViento) {
    t.aviso('info', 'En zona A no se considera sobrecarga de hielo: se ignora la hipótesis de hielo + viento.', refH);
  }

  /* --- Coeficiente de seguridad --- */
  const csMinNorma = c.alambre ? H.csAlambre : H.csCableado;
  t.comprobar({ id: 'csNorma', descripcion: `Coeficiente de seguridad adoptado no inferior al mínimo (${c.alambre ? 'alambre' : 'cable'})`, expresion: 'CS \\ge CS_{min}',
    valor: d.cs, operador: '>=', limite: csMinNorma, unidad: '', referencia: 'ITC-LAT 07 ap. 3.2.1' });
  const Tmax = t.paso({ id: 'Tmax', titulo: 'Tracción máxima admisible en el amarre', simbolo: 'T_{máx}', formula: '\\dfrac{T_R}{CS}', sustitucion: `\\dfrac{${texMiles(R)}}{${tex(d.cs, 2)}}`,
    valor: R / d.cs, unidad: 'daN', referencia: 'ITC-LAT 07 ap. 3.2.1' });

  /* --- Límites → tensión equivalente a 15 °C sin sobrecarga --- */
  interface Limite { id: string; nombre: string; theta: number; p: number; Tl: number; apoyo: boolean; tipo: EstadoMecanico['tipo'] }
  const tV = H.tViento[zona];
  const tH = H.tHielo[zona];
  const limites: Limite[] = [
    { id: 'viento', nombre: `Tracción máxima: viento ${V} km/h a ${tV} °C`, theta: tV, p: pv, Tl: Tmax, apoyo: true, tipo: 'traccion' },
  ];
  if (ph !== null && tH !== null) limites.push({ id: 'hielo', nombre: `Tracción máxima: hielo a ${tH} °C`, theta: tH, p: ph, Tl: Tmax, apoyo: true, tipo: 'traccion' });
  if (phv !== null && tH !== null) limites.push({ id: 'hieloViento', nombre: `Tracción máxima: hielo + viento ${H.presionViento.VhieloViento} km/h a ${tH} °C`, theta: tH, p: phv, Tl: Tmax, apoyo: true, tipo: 'traccion' });
  limites.push({ id: 'eds', nombre: `EDS: ${formatear(d.eds)} % a 15 °C`, theta: 15, p: c.p, Tl: d.eds / 100 * R, apoyo: false, tipo: 'vibraciones' });
  if (d.chs !== undefined) {
    t.usarTabla(CRITERIOS_ENDESA_AEREAS);
    limites.push({ id: 'chs', nombre: `CHS: ${formatear(d.chs)} % a ${CRITERIOS_ENDESA_AEREAS.datos.tChs} °C`, theta: CRITERIOS_ENDESA_AEREAS.datos.tChs, p: c.p, Tl: d.chs / 100 * R, apoyo: false, tipo: 'vibraciones' });
  }

  let gob: { T15: number; lim: Limite } | null = null;
  for (const l of limites) {
    const Th = l.apoyo ? horizontalDesdeApoyo(l.Tl, l.p, ar) : l.Tl;
    const T15 = cambioCondiciones(ar, Th, l.p, l.theta, c.p, 15, c);
    t.paso({ id: `T15_${l.id}`, titulo: `Tensión equivalente a 15 °C sin sobrecarga desde «${l.nombre}»`, simbolo: 'T_{15}',
      formula: l.apoyo ? '\\text{cambio de condiciones desde } T_h = \\dfrac{T_{máx}}{\\cosh(a_r p/2T_h)}' : '\\text{cambio de condiciones desde } T_h = k\\cdot T_R',
      sustitucion: `\\text{desde } T_h = ${texMiles(Th, 1)}\\ \\text{daN},\\ p = ${tex(l.p, 4)},\\ \\theta = ${l.theta}\\ °C`,
      valor: T15, unidad: 'daN', referencia: l.tipo === 'traccion' ? 'ITC-LAT 07 ap. 3.2.1' : l.id === 'eds' ? 'ITC-LAT 07 ap. 3.2.2' : referenciaDe(CRITERIOS_ENDESA_AEREAS) });
    if (!gob || T15 < gob.T15) gob = { T15, lim: l };
  }
  const T15 = t.paso({ id: 'T15', titulo: `Tensión de tendido a 15 °C (gobierna «${gob!.lim.nombre}»)`, simbolo: 'T_{15}', formula: '\\min(T_{15,i})',
    valor: gob!.T15, unidad: 'daN', referencia: 'ITC-LAT 07 ap. 3.2' });

  /* --- Estados --- */
  const estado = (id: string, nombre: string, theta: number, p: number, tipo: EstadoMecanico['tipo']): EstadoMecanico => {
    const T = cambioCondiciones(ar, T15, c.p, 15, p, theta, c);
    const Tapoyo = traccionApoyo(T, p, ar);
    return { id, nombre, theta, p, T, Tapoyo, pct: 100 * T / R, cs: R / Tapoyo, flecha: flechaCatenaria(T, p, ar), tipo };
  };
  const tFlecha = d.tFlecha ?? (d.categoriaEspecial ? H.tFlechaMinEspecial : H.tFlechaMin);
  const estados: EstadoMecanico[] = limites.map((l) => estado(l.id, l.nombre, l.theta, l.p, l.tipo));
  estados.push(estado('fViento', `Flecha máxima: viento ${V} km/h a ${H.tFlechaViento} °C`, H.tFlechaViento, pv, 'flecha'));
  estados.push(estado('fTemp', `Flecha máxima: temperatura ${formatear(tFlecha)} °C`, tFlecha, c.p, 'flecha'));
  if (ph !== null) estados.push(estado('fHielo', `Flecha máxima: hielo a ${H.tFlechaHielo} °C`, H.tFlechaHielo, ph, 'flecha'));
  estados.push(estado('fMin', `Flecha mínima: ${tV} °C sin sobrecarga`, tV, c.p, 'otro'));

  for (const e of estados) {
    t.paso({ id: `T_${e.id}`, titulo: e.nombre, simbolo: 'T_h', formula: '\\text{cambio de condiciones desde } T_{15}',
      sustitucion: `p = ${tex(e.p, 4)}\\ \\text{daN/m},\\ \\theta = ${formatear(e.theta)}\\ °C`, valor: e.T, unidad: 'daN',
      nota: `Amarre ${formatear(e.Tapoyo, 1)} daN · ${formatear(e.pct, 1)} % · CS ${formatear(e.cs, 2)} · flecha ${formatear(e.flecha, 2)} m`, referencia: 'ITC-LAT 07 ap. 3.2' });
  }

  /* --- Comprobaciones --- */
  const traccion = estados.filter((e) => e.tipo === 'traccion');
  for (const e of traccion) {
    t.comprobar({ id: `cs_${e.id}`, descripcion: `${e.nombre}: tracción en el amarre`, expresion: 'T_{amarre} \\le T_R/CS', valor: e.Tapoyo, operador: '<=', limite: Tmax, unidad: 'daN',
      referencia: 'ITC-LAT 07 ap. 3.2.1' });
  }
  const eds = estados.find((e) => e.id === 'eds')!;
  const limEds = d.amortiguadores ? H.edsCon : H.edsSin;
  t.comprobar({ id: 'eds', descripcion: `Fenómenos vibratorios: EDS a 15 °C (${d.amortiguadores ? 'con' : 'sin'} amortiguadores)`, expresion: 'T_{15}/T_R \\le EDS_{máx}',
    valor: eds.pct, operador: '<=', limite: limEds, unidad: '%', referencia: 'ITC-LAT 07 ap. 3.2.2' });
  const chs = estados.find((e) => e.id === 'chs');
  if (chs && d.chs !== undefined) {
    t.comprobar({ id: 'chs', descripcion: `CHS a ${chs.theta} °C (criterio de la distribuidora)`, expresion: 'T_{-5}/T_R \\le CHS', valor: chs.pct, operador: '<=', limite: d.chs, unidad: '%',
      referencia: referenciaDe(CRITERIOS_ENDESA_AEREAS) });
  }
  if (tFlecha < (d.categoriaEspecial ? H.tFlechaMinEspecial : H.tFlechaMin)) {
    t.aviso('advertencia', `La temperatura de flecha máxima (${formatear(tFlecha)} °C) es inferior a la mínima de la ITC-LAT 07 ap. 3.2.3 (${d.categoriaEspecial ? 85 : 50} °C).`, 'ITC-LAT 07 ap. 3.2.3');
  }
  if (d.chs !== undefined || d.cs === 3) {
    t.aviso('verificar', 'Las tablas de e-distribución limitan la componente horizontal en vanos largos a ≈ rotura/3,04 (p. ej. LA-56: 539 daN), algo más que el criterio de la ITC aplicado aquí (tracción en el amarre ≤ rotura/CS). Comprobar con la distribuidora en vanos en los que gobierne la tracción máxima.', referenciaDe(CRITERIOS_ENDESA_AEREAS));
  }

  const flechas = estados.filter((e) => e.tipo === 'flecha');
  const fMax = flechas.reduce((m, e) => (e.flecha > m.flecha ? e : m));
  t.paso({ id: 'fmax', titulo: `Flecha máxima en el vano de regulación (${fMax.nombre})`, simbolo: 'f_{máx}', formula: '\\dfrac{T}{p}\\left(\\cosh\\dfrac{a_r p}{2T} - 1\\right)',
    sustitucion: `\\dfrac{${texMiles(fMax.T, 1)}}{${tex(fMax.p, 4)}}\\left(\\cosh\\dfrac{${tex(ar, 1)}\\cdot ${tex(fMax.p, 4)}}{2\\cdot ${texMiles(fMax.T, 1)}} - 1\\right)`,
    valor: fMax.flecha, unidad: 'm', referencia: 'ITC-LAT 07 ap. 3.2.3' });
  const fMaxMayor = vanos.length > 1
    ? t.paso({ id: 'fmaxVano', titulo: `Flecha máxima en el vano mayor (${formatear(aMayor)} m)`, simbolo: 'f_a', formula: 'f_r\\left(\\dfrac{a}{a_r}\\right)^2',
      sustitucion: `${tex(fMax.flecha, 3)}\\left(\\dfrac{${tex(aMayor)}}{${tex(ar, 2)}}\\right)^2`, valor: fMax.flecha * (aMayor / ar) ** 2, unidad: 'm', referencia: 'ITC-LAT 07 ap. 3.2.3' })
    : fMax.flecha;

  /* --- Tabla de tendido --- */
  const tendido: FilaTendido[] = TEMPERATURAS_TENDIDO.map((theta) => {
    const T = cambioCondiciones(ar, T15, c.p, 15, c.p, theta, c);
    const fr = flechaCatenaria(T, c.p, ar);
    return { theta, T, flechas: vanos.map((a) => (vanos.length > 1 ? fr * (a / ar) ** 2 : fr)) };
  });

  const TapoyoMax = Math.max(...traccion.map((e) => e.Tapoyo));
  return t.resultado({
    conductor: c.nombre, ar, pv, ph, phv, T15, edsPct: 100 * T15 / R, limitante: gob!.lim.nombre,
    TapoyoMax, csMin: R / TapoyoMax, flechaMax: fMax.flecha, hipotesisFlechaMax: fMax.nombre, flechaMaxVanoMayor: fMaxMayor,
    estados, tendido, vanos,
  });
}

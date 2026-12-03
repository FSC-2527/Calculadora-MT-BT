import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { tex } from '../../comun/formato';
import type { Aislamiento, Material, Resultado } from '../../comun/tipos';
import { aislamiento, enRango, exigir, material, positivo } from '../../comun/validacion';
import { escalonSuperior, interpolar } from '../../comun/tablas';
import { referenciaDe, type TablaNormativa } from '../../../data/normativa/esquema';
import {
  IZ_AL_PVC_2, IZ_AL_PVC_3, IZ_AL_XLPE_2, IZ_AL_XLPE_3, IZ_CU_PVC_2, IZ_CU_PVC_3, IZ_CU_XLPE_2, IZ_CU_XLPE_3, METODOS_AIRE,
  type MetodoAire, type TablaIz,
} from '../../../data/normativa/bt/intensidades-admisibles';
import { FACTOR_AGRUPAMIENTO_AIRE, FACTOR_TEMPERATURA_AIRE } from '../../../data/normativa/bt/factores-correccion';
import {
  FACTOR_AGRUPAMIENTO_ITC_BT_07, FACTOR_BAJO_TUBO_ITC_BT_07, FACTOR_PROFUNDIDAD_ITC_BT_07, FACTOR_RESISTIVIDAD_ITC_BT_07,
  FACTOR_TEMPERATURA_AIRE_ITC_BT_07, FACTOR_TEMPERATURA_TERRENO_ITC_BT_07, ITC_BT_07_REFERENCIA,
  IZ_ITC_BT_07_ENTERRADO, IZ_ITC_BT_07_GALERIA, izITC07, type DisposicionCable,
} from '../../../data/normativa/bt/itc-bt-07';
import { TEMPERATURAS_AISLAMIENTO } from '../../../data/normativa/comun/conductores';

/**
 * Intensidad admisible Iz = Iz0 · K, con K = producto de factores de corrección.
 *  - Instalaciones al aire / empotradas: UNE-HD 60364-5-52 (ITC-BT-19).
 *  - Redes subterráneas de distribución (enterrado y galerías): ITC-BT-07.
 */

export const METODOS = [...METODOS_AIRE, 'enterrado', 'galeria'] as const;
export type MetodoInstalacion = (typeof METODOS)[number];
const esITC07 = (m: MetodoInstalacion) => m === 'enterrado' || m === 'galeria';

export const ETIQUETAS_METODO: Record<MetodoInstalacion, string> = {
  A1: 'A1 — Conductores aislados en tubo en pared aislante',
  A2: 'A2 — Cable multiconductor en tubo en pared aislante',
  B1: 'B1 — Conductores aislados en tubo sobre pared o empotrado',
  B2: 'B2 — Cable multiconductor en tubo sobre pared',
  C: 'C — Cable sobre pared (grapado)',
  E: 'E — Cable multiconductor al aire (bandeja perforada)',
  enterrado: 'Enterrado — cables 0,6/1 kV (ITC-BT-07)',
  galeria: 'Al aire en galería ventilada (ITC-BT-07)',
};

export const TIPOS_TUBO = ['no', 'mismo-tubo', 'tubos-separados', 'corto-relleno'] as const;
export type TipoTubo = (typeof TIPOS_TUBO)[number];
export const ETIQUETAS_TUBO: Record<TipoTubo, string> = {
  no: 'Directamente enterrado',
  'mismo-tubo': 'Bajo tubo (terna o tripolar en un tubo) — × 0,8',
  'tubos-separados': 'Cuatro unipolares en sendos tubos — × 0,9',
  'corto-relleno': 'Tubo ≤ 15 m relleno de aglomerado — sin corrección',
};

export const esquemaFactores = z.object({
  material,
  aislamiento,
  metodo: z.enum(METODOS, { error: 'Método de instalación no válido' }),
  conductoresCargados: z.union([z.literal(2), z.literal(3)]),
  /** Disposición (sólo ITC-BT-07): terna de unipolares o un cable tripolar/tetrapolar. */
  disposicionCable: z.enum(['unipolares', 'multipolar']).default('unipolares'),
  /** Temperatura del aire (°C) o del terreno si el método es "enterrado". */
  temperaturaAmbiente: enRango('Temperatura ambiente', -10, 80, '°C'),
  agrupamiento: z.object({
    disposicion: z.enum(['empotrados-o-en-haz', 'capa-pared', 'capa-techo', 'bandeja-perforada', 'bandeja-escalera']).default('empotrados-o-en-haz'),
    circuitos: z.number({ error: 'Nº de circuitos: obligatorio' }).int({ error: 'Nº de circuitos: entero' }).min(1, { error: 'Nº de circuitos ≥ 1' }).max(40).default(1),
    /** Separación entre ternas enterradas (m); 0 = en contacto. */
    separacion: z.number().min(0).default(0),
  }).default({ disposicion: 'empotrados-o-en-haz', circuitos: 1, separacion: 0 }),
  resistividadTermica: positivo('Resistividad térmica').default(ITC_BT_07_REFERENCIA.resistividadTermica),
  profundidad: positivo('Profundidad').default(ITC_BT_07_REFERENCIA.profundidad),
  tubo: z.enum(TIPOS_TUBO).default('no'),
  /** Factor adicional introducido por el técnico (p. ej. armónicos, exposición solar). */
  factorAdicional: z.number().refine((x) => x > 0 && x <= 1.5, { error: 'Factor adicional entre 0 y 1,5' }).default(1),
});

export type EntradaFactores = z.input<typeof esquemaFactores>;
export type DatosFactores = z.output<typeof esquemaFactores>;

export interface SalidaFactores {
  temperatura: number;
  agrupamiento: number;
  resistividad: number;
  profundidad: number;
  bajoTubo: number;
  adicional: number;
  total: number;
}

export function tablaIzAire(mat: Material, ais: Aislamiento, cargados: 2 | 3): TablaNormativa<TablaIz> | undefined {
  if (mat === 'Al') {
    if (ais === 'PVC') return cargados === 2 ? IZ_AL_PVC_2 : IZ_AL_PVC_3;
    return cargados === 2 ? IZ_AL_XLPE_2 : IZ_AL_XLPE_3;
  }
  if (ais === 'PVC') return cargados === 2 ? IZ_CU_PVC_2 : IZ_CU_PVC_3;
  return cargados === 2 ? IZ_CU_XLPE_2 : IZ_CU_XLPE_3;
}

/**
 * Iz0 de tabla (A) o undefined si la combinación no está tabulada.
 * En la ITC-BT-07 enterrada, dos conductores cargados → × 1,225 (notas 2 y 3 de las tablas 4 y 5).
 */
export function izTabla(mat: Material, ais: Aislamiento, metodo: MetodoInstalacion, cargados: 2 | 3, seccion: number, disp: DisposicionCable = 'unipolares'): number | undefined {
  if (metodo === 'enterrado') {
    const v = izITC07(IZ_ITC_BT_07_ENTERRADO.datos[mat], seccion, disp, ais);
    return v === undefined ? undefined : cargados === 2 ? v * FACTOR_BAJO_TUBO_ITC_BT_07.datos.factorDosUnipolares : v;
  }
  if (metodo === 'galeria') return izITC07(IZ_ITC_BT_07_GALERIA.datos[mat], seccion, disp, ais);
  const tabla = tablaIzAire(mat, ais, cargados);
  if (!tabla) return undefined;
  const col = tabla.datos.columnas.indexOf(metodo as MetodoAire);
  const v = tabla.datos.filas.find((f) => f[0] === seccion)?.[col + 1];
  return v !== undefined && Number.isFinite(v) ? v : undefined; // NaN: sección no tabulada para ese método
}

export function tablaIzUsada(mat: Material, ais: Aislamiento, metodo: MetodoInstalacion, cargados: 2 | 3): TablaNormativa<unknown> | undefined {
  if (metodo === 'enterrado') return IZ_ITC_BT_07_ENTERRADO;
  if (metodo === 'galeria') return IZ_ITC_BT_07_GALERIA;
  return tablaIzAire(mat, ais, cargados);
}

/** Secciones tabuladas disponibles para la combinación dada. */
export function seccionesTabuladas(mat: Material, ais: Aislamiento, metodo: MetodoInstalacion, cargados: 2 | 3, disp: DisposicionCable = 'unipolares'): number[] {
  if (esITC07(metodo)) {
    const t = (metodo === 'enterrado' ? IZ_ITC_BT_07_ENTERRADO : IZ_ITC_BT_07_GALERIA).datos[mat];
    return t.filas.map((f) => f[0]).filter((s) => izITC07(t, s, disp, ais) !== undefined);
  }
  const t = tablaIzAire(mat, ais, cargados);
  if (!t) return [];
  const col = t.datos.columnas.indexOf(metodo as MetodoAire);
  return t.datos.filas.filter((f) => Number.isFinite(f[col + 1])).map((f) => f[0]);
}

/** Calcula el producto de factores de corrección (independiente de la sección). */
export function calcularFactores(entrada: EntradaFactores): Resultado<SalidaFactores> {
  const d = exigir(esquemaFactores, entrada);
  return factoresDesdeDatos(d);
}

/** Factor de temperatura de la ITC-BT-07: tabla, y fuera de ella √((θs−θ)/(θs−θref)). */
function factorTempITC07(tabla: Record<number, number>, thS: number, thRef: number, th: number) {
  const ks = Object.keys(tabla).map(Number);
  if (th >= Math.min(...ks) && th <= Math.max(...ks)) return { ...interpolar(tabla, th), formula: false };
  return { valor: Math.sqrt(Math.max(0, (thS - th) / (thS - thRef))), interpolado: false, fueraDeRango: false, formula: true };
}

export function factoresDesdeDatos(d: DatosFactores): Resultado<SalidaFactores> {
  const t = new Traza();
  const f: SalidaFactores = { temperatura: 1, agrupamiento: 1, resistividad: 1, profundidad: 1, bajoTubo: 1, adicional: d.factorAdicional, total: 1 };
  const thS = TEMPERATURAS_AISLAMIENTO.datos[d.aislamiento].servicio as 90 | 70;

  if (d.metodo === 'enterrado') {
    const tt = FACTOR_TEMPERATURA_TERRENO_ITC_BT_07;
    const r = factorTempITC07(tt.datos[thS], thS, ITC_BT_07_REFERENCIA.temperaturaTerreno, d.temperaturaAmbiente);
    t.usarTabla(tt);
    f.temperatura = t.paso({
      id: 'Ft', titulo: 'Factor por temperatura del terreno', simbolo: 'F_\\theta',
      formula: r.formula ? '\\sqrt{\\dfrac{\\theta_s-\\theta_t}{\\theta_s-25}}' : '',
      sustitucion: r.formula ? `\\sqrt{\\dfrac{${thS}-${tex(d.temperaturaAmbiente)}}{${thS}-25}}` : `\\theta_t = ${tex(d.temperaturaAmbiente)}\\ ^{\\circ}\\mathrm{C},\\ \\theta_s = ${thS}\\ ^{\\circ}\\mathrm{C}`,
      valor: r.valor, unidad: '', referencia: referenciaDe(tt), ...(r.interpolado ? { nota: 'Interpolado linealmente' } : {}),
    });

    const tr = FACTOR_RESISTIVIDAD_ITC_BT_07;
    const res = interpolar(tr.datos[d.disposicionCable], d.resistividadTermica);
    t.usarTabla(tr);
    if (res.fueraDeRango) t.aviso('advertencia', 'Resistividad térmica fuera del rango tabulado (0,8–2,8 K·m/W): se toma el valor extremo.');
    f.resistividad = t.paso({ id: 'Fr', titulo: 'Factor por resistividad térmica del terreno', simbolo: 'F_\\rho', formula: '',
      sustitucion: `\\rho_T = ${tex(d.resistividadTermica)}\\ \\mathrm{K\\cdot m/W},\\ \\text{${d.disposicionCable === 'unipolares' ? 'unipolares' : 'tripolar'}}`, valor: res.valor, unidad: '',
      referencia: referenciaDe(tr), ...(res.interpolado ? { nota: 'Interpolado linealmente' } : {}) });

    const prof = interpolar(FACTOR_PROFUNDIDAD_ITC_BT_07.datos, d.profundidad);
    t.usarTabla(FACTOR_PROFUNDIDAD_ITC_BT_07);
    if (prof.fueraDeRango) t.aviso('advertencia', 'Profundidad fuera del rango tabulado (0,4–1,2 m): se toma el valor extremo.');
    f.profundidad = t.paso({ id: 'Fp', titulo: 'Factor por profundidad', simbolo: 'F_p', formula: '',
      sustitucion: `h = ${tex(d.profundidad)}\\ \\mathrm{m}`, valor: prof.valor, unidad: '',
      referencia: referenciaDe(FACTOR_PROFUNDIDAD_ITC_BT_07), ...(prof.interpolado ? { nota: 'Interpolado linealmente' } : {}) });

    if (d.agrupamiento.circuitos > 1) {
      const seps = Object.keys(FACTOR_AGRUPAMIENTO_ITC_BT_07.datos).map(Number).sort((a, b) => a - b);
      // separación conservadora: la tabulada inmediatamente inferior
      const sep = [...seps].reverse().find((s) => s <= d.agrupamiento.separacion + 1e-9) ?? 0;
      const g = escalonSuperior(FACTOR_AGRUPAMIENTO_ITC_BT_07.datos[sep]!, d.agrupamiento.circuitos);
      t.usarTabla(FACTOR_AGRUPAMIENTO_ITC_BT_07);
      if (g.fueraDeRango) t.aviso('advertencia', 'Más de 12 cables o ternas en la zanja: se toma el factor de 12 (estudio específico recomendado).');
      f.agrupamiento = t.paso({ id: 'Fg', titulo: 'Factor por agrupamiento de cables o ternas', simbolo: 'F_g', formula: '',
        sustitucion: `n = ${d.agrupamiento.circuitos},\\ d = ${tex(sep)}\\ \\mathrm{m}`, valor: g.valor, unidad: '',
        referencia: referenciaDe(FACTOR_AGRUPAMIENTO_ITC_BT_07) });
    }
    if (d.tubo !== 'no') {
      const ft = FACTOR_BAJO_TUBO_ITC_BT_07;
      t.usarTabla(ft);
      const v = d.tubo === 'mismo-tubo' ? ft.datos.ternaEnTubo : d.tubo === 'tubos-separados' ? ft.datos.cuatroUnipolaresEnTubos : 1;
      f.bajoTubo = t.paso({ id: 'Ftubo', titulo: `Factor por instalación bajo tubo (${ETIQUETAS_TUBO[d.tubo].split(' —')[0]})`, simbolo: 'F_{tubo}', formula: '',
        valor: v, unidad: '', referencia: referenciaDe(ft) });
      if (d.agrupamiento.circuitos > 1) t.aviso('advertencia', 'Agrupación de tubos: la ITC-BT-07 (ap. 3.1.3) exige estudiar cada caso individualmente según la posición de cada tubo.', 'ITC-BT-07 ap. 3.1.3');
    }
  } else if (d.metodo === 'galeria') {
    const ta = FACTOR_TEMPERATURA_AIRE_ITC_BT_07;
    const r = factorTempITC07(ta.datos[thS], thS, ITC_BT_07_REFERENCIA.temperaturaAire, d.temperaturaAmbiente);
    t.usarTabla(ta);
    f.temperatura = t.paso({ id: 'Ft', titulo: 'Factor por temperatura del aire', simbolo: 'F_\\theta',
      formula: r.formula ? '\\sqrt{\\dfrac{\\theta_s-\\theta_a}{\\theta_s-40}}' : '',
      sustitucion: r.formula ? `\\sqrt{\\dfrac{${thS}-${tex(d.temperaturaAmbiente)}}{${thS}-40}}` : `\\theta_a = ${tex(d.temperaturaAmbiente)}\\ ^{\\circ}\\mathrm{C},\\ \\theta_s = ${thS}\\ ^{\\circ}\\mathrm{C}`,
      valor: r.valor, unidad: '', referencia: referenciaDe(ta), ...(r.interpolado ? { nota: 'Interpolado linealmente' } : {}) });
    if (d.agrupamiento.circuitos > 1) {
      t.aviso('verificar', 'Las tablas 14 y 15 de la ITC-BT-07 (agrupamiento en galerías) no están cargadas: introduzca el factor de agrupamiento como "factor adicional".', 'ITC-BT-07, Tablas 14 y 15');
    }
  } else {
    const temp = interpolar(FACTOR_TEMPERATURA_AIRE.datos[d.aislamiento], d.temperaturaAmbiente);
    t.usarTabla(FACTOR_TEMPERATURA_AIRE);
    if (temp.fueraDeRango) t.aviso('advertencia', 'Temperatura ambiente fuera del rango tabulado: se toma el valor extremo.');
    f.temperatura = t.paso({ id: 'Ft', titulo: 'Factor por temperatura del aire', simbolo: 'F_\\theta', formula: '',
      sustitucion: `\\theta_a = ${tex(d.temperaturaAmbiente)}\\ ^{\\circ}\\mathrm{C},\\ \\text{${d.aislamiento}}`, valor: temp.valor, unidad: '',
      referencia: referenciaDe(FACTOR_TEMPERATURA_AIRE), ...(temp.interpolado ? { nota: 'Interpolado linealmente' } : {}) });
    if (d.temperaturaAmbiente < 40) {
      t.aviso('info', 'ITC-BT-19 ap. 2.2.3 toma como referencia 40 °C en instalaciones interiores; compruebe la temperatura adoptada.', 'ITC-BT-19 ap. 2.2.3');
    }
    if (d.agrupamiento.circuitos > 1 || d.agrupamiento.disposicion === 'capa-techo') {
      const g = escalonSuperior(FACTOR_AGRUPAMIENTO_AIRE.datos.factores[d.agrupamiento.disposicion], d.agrupamiento.circuitos);
      t.usarTabla(FACTOR_AGRUPAMIENTO_AIRE);
      f.agrupamiento = t.paso({ id: 'Fg', titulo: 'Factor por agrupamiento', simbolo: 'F_g', formula: '',
        sustitucion: `n = ${d.agrupamiento.circuitos}\\ \\text{(${FACTOR_AGRUPAMIENTO_AIRE.datos.etiquetas[d.agrupamiento.disposicion].replace(/[—()]/g, ' ').trim()})}`,
        valor: g.valor, unidad: '', referencia: referenciaDe(FACTOR_AGRUPAMIENTO_AIRE) });
    }
  }

  if (d.factorAdicional !== 1) {
    t.paso({ id: 'Fad', titulo: 'Factor adicional (introducido por el usuario)', simbolo: 'F_{ad}', formula: '', valor: d.factorAdicional, unidad: '' });
    t.aviso('info', 'Se ha aplicado un factor de corrección adicional introducido manualmente; justifíquelo en la memoria.');
  }

  f.total = f.temperatura * f.agrupamiento * f.resistividad * f.profundidad * f.bajoTubo * f.adicional;
  const ent = d.metodo === 'enterrado';
  const nombres = ent ? 'F_\\theta\\cdot F_\\rho\\cdot F_p\\cdot F_g\\cdot F_{tubo}\\cdot F_{ad}' : 'F_\\theta\\cdot F_g\\cdot F_{ad}';
  const vals = ent ? [f.temperatura, f.resistividad, f.profundidad, f.agrupamiento, f.bajoTubo, f.adicional] : [f.temperatura, f.agrupamiento, f.adicional];
  t.paso({ id: 'K', titulo: 'Factor de corrección total', simbolo: 'K', formula: nombres,
    sustitucion: vals.map((v) => tex(v, 4)).join('\\cdot '), valor: f.total, unidad: '' });
  return t.resultado(f);
}

// --------------------------------------------------------------------------

export const esquemaIntensidadAdmisible = esquemaFactores.extend({
  seccion: positivo('Sección'),
});
export type EntradaIntensidadAdmisible = z.input<typeof esquemaIntensidadAdmisible>;

export interface SalidaIntensidadAdmisible {
  iz0: number;
  factores: SalidaFactores;
  iz: number;
}

/** Intensidad admisible de una sección concreta. */
export function calcularIntensidadAdmisible(entrada: EntradaIntensidadAdmisible): Resultado<SalidaIntensidadAdmisible> {
  const d = exigir(esquemaIntensidadAdmisible, entrada);
  const t = new Traza();
  const tabla = tablaIzUsada(d.material, d.aislamiento, d.metodo, d.conductoresCargados);
  const iz0 = izTabla(d.material, d.aislamiento, d.metodo, d.conductoresCargados, d.seccion, d.disposicionCable);
  if (!tabla || iz0 === undefined) {
    throw new Error(`No hay intensidad admisible tabulada para ${d.material} ${d.aislamiento}, método ${d.metodo}, ${d.seccion} mm²`
      + (d.material === 'Al' && !esITC07(d.metodo) ? '. Las tablas de aluminio de la UNE-HD 60364-5-52 están pendientes de cargar (use el método de galería o enterrado de la ITC-BT-07 si procede).' : ''));
  }
  t.usarTabla(tabla);
  const dos = d.metodo === 'enterrado' && d.conductoresCargados === 2;
  const desc = esITC07(d.metodo) ? `\\text{${ETIQUETAS_METODO[d.metodo].split(' (')[0]}, ${d.disposicionCable === 'unipolares' ? 'unipolares' : 'tripolar'}}` : `\\text{método }${d.metodo},\\ ${d.conductoresCargados}\\ \\text{cargados}`;
  t.paso({ id: 'Iz0', titulo: 'Intensidad admisible de tabla', simbolo: 'I_{z0}', formula: dos ? 'I_{tabla}\\cdot 1{,}225' : '',
    sustitucion: `\\text{${d.material} ${d.aislamiento}},\\ ${desc},\\ ${tex(d.seccion)}\\ \\mathrm{mm^2}`,
    valor: iz0, unidad: 'A', referencia: referenciaDe(tabla), ...(dos ? { nota: 'Dos unipolares o cable bipolar: × 1,225 (ITC-BT-07, notas de las tablas 4 y 5)' } : {}) });
  const factores = t.incorporar(factoresDesdeDatos(d));
  const iz = t.paso({ id: 'Iz', titulo: 'Intensidad admisible corregida', simbolo: 'I_z', formula: 'I_{z0}\\cdot K',
    sustitucion: `${tex(iz0)}\\cdot ${tex(factores.total, 4)}`, valor: iz0 * factores.total, unidad: 'A' });
  return t.resultado({ iz0, factores, iz });
}

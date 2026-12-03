import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { tex } from '../../comun/formato';
import type { Aislamiento, Material, Resultado } from '../../comun/tipos';
import { aislamiento, enRango, exigir, material, positivo } from '../../comun/validacion';
import { escalonSuperior, interpolar } from '../../comun/tablas';
import { referenciaDe, type TablaNormativa } from '../../../data/normativa/esquema';
import {
  IZ_CU_PVC_2, IZ_CU_PVC_3, IZ_CU_XLPE_2, IZ_CU_XLPE_3, METODOS_AIRE,
  type MetodoAire, type TablaIz,
} from '../../../data/normativa/bt/intensidades-admisibles';
import { FACTOR_AGRUPAMIENTO_AIRE, FACTOR_TEMPERATURA_AIRE } from '../../../data/normativa/bt/factores-correccion';
import {
  FACTOR_AGRUPAMIENTO_ITC_BT_07, FACTOR_BAJO_TUBO_ITC_BT_07, FACTOR_PROFUNDIDAD_ITC_BT_07,
  FACTOR_RESISTIVIDAD_ITC_BT_07, ITC_BT_07_REFERENCIA, IZ_ITC_BT_07_XLPE,
} from '../../../data/normativa/bt/itc-bt-07';
import { TEMPERATURAS_AISLAMIENTO } from '../../../data/normativa/comun/conductores';

/**
 * Intensidad admisible Iz = Iz0 · K, con K = producto de factores de corrección.
 *  - Instalaciones al aire / empotradas: UNE-HD 60364-5-52 (ITC-BT-19).
 *  - Redes subterráneas de distribución: ITC-BT-07.
 */

export const METODOS = [...METODOS_AIRE, 'enterrado'] as const;
export type MetodoInstalacion = (typeof METODOS)[number];

export const ETIQUETAS_METODO: Record<MetodoInstalacion, string> = {
  A1: 'A1 — Conductores aislados en tubo en pared aislante',
  A2: 'A2 — Cable multiconductor en tubo en pared aislante',
  B1: 'B1 — Conductores aislados en tubo sobre pared o empotrado',
  B2: 'B2 — Cable multiconductor en tubo sobre pared',
  C: 'C — Cable sobre pared (grapado)',
  E: 'E — Cable multiconductor al aire (bandeja perforada)',
  enterrado: 'Enterrado — Terna de unipolares XLPE (ITC-BT-07)',
};

export const esquemaFactores = z.object({
  material,
  aislamiento,
  metodo: z.enum(METODOS, { error: 'Método de instalación no válido' }),
  conductoresCargados: z.union([z.literal(2), z.literal(3)]),
  /** Temperatura del aire (°C) o del terreno si el método es "enterrado". */
  temperaturaAmbiente: enRango('Temperatura ambiente', -10, 80, '°C'),
  agrupamiento: z.object({
    disposicion: z.enum(['empotrados-o-en-haz', 'capa-pared', 'capa-techo', 'bandeja-perforada', 'bandeja-escalera']).default('empotrados-o-en-haz'),
    circuitos: z.number().int({ error: 'Nº de circuitos: entero' }).min(1, { error: 'Nº de circuitos ≥ 1' }).max(40).default(1),
    /** Separación entre ternas enterradas (m); 0 = en contacto. */
    separacion: z.number().min(0).default(0),
  }).default({ disposicion: 'empotrados-o-en-haz', circuitos: 1, separacion: 0 }),
  resistividadTermica: positivo('Resistividad térmica').default(ITC_BT_07_REFERENCIA.resistividadTermica),
  profundidad: positivo('Profundidad').default(ITC_BT_07_REFERENCIA.profundidad),
  bajoTubo: z.boolean().default(false),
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

export function tablaIzAire(material: Material, ais: Aislamiento, cargados: 2 | 3): TablaNormativa<TablaIz> | undefined {
  if (material !== 'Cu') return undefined; // VERIFICAR: tablas de Al pendientes de cargar
  if (ais === 'PVC') return cargados === 2 ? IZ_CU_PVC_2 : IZ_CU_PVC_3;
  return cargados === 2 ? IZ_CU_XLPE_2 : IZ_CU_XLPE_3;
}

/** Iz0 de tabla (A) o undefined si la combinación no está tabulada. */
export function izTabla(material: Material, ais: Aislamiento, metodo: MetodoInstalacion, cargados: 2 | 3, seccion: number): number | undefined {
  if (metodo === 'enterrado') {
    if (ais !== 'XLPE') return undefined;
    return IZ_ITC_BT_07_XLPE.datos[material][seccion];
  }
  const tabla = tablaIzAire(material, ais, cargados);
  if (!tabla) return undefined;
  const col = tabla.datos.columnas.indexOf(metodo as MetodoAire);
  const fila = tabla.datos.filas.find((f) => f[0] === seccion);
  return fila ? fila[col + 1] : undefined;
}

export function tablaIzUsada(material: Material, ais: Aislamiento, metodo: MetodoInstalacion, cargados: 2 | 3) {
  return metodo === 'enterrado' ? IZ_ITC_BT_07_XLPE : tablaIzAire(material, ais, cargados);
}

/** Secciones tabuladas disponibles para la combinación dada. */
export function seccionesTabuladas(material: Material, ais: Aislamiento, metodo: MetodoInstalacion, cargados: 2 | 3): number[] {
  if (metodo === 'enterrado') return ais === 'XLPE' ? Object.keys(IZ_ITC_BT_07_XLPE.datos[material]).map(Number).sort((a, b) => a - b) : [];
  const t = tablaIzAire(material, ais, cargados);
  return t ? t.datos.filas.map((f) => f[0]) : [];
}

/** Calcula el producto de factores de corrección (independiente de la sección). */
export function calcularFactores(entrada: EntradaFactores): Resultado<SalidaFactores> {
  const d = exigir(esquemaFactores, entrada);
  return factoresDesdeDatos(d);
}

export function factoresDesdeDatos(d: DatosFactores): Resultado<SalidaFactores> {
  const t = new Traza();
  const f: SalidaFactores = { temperatura: 1, agrupamiento: 1, resistividad: 1, profundidad: 1, bajoTubo: 1, adicional: d.factorAdicional, total: 1 };

  if (d.metodo === 'enterrado') {
    const thMax = TEMPERATURAS_AISLAMIENTO.datos[d.aislamiento].servicio;
    const th0 = ITC_BT_07_REFERENCIA.temperaturaTerreno;
    t.usarTabla(TEMPERATURAS_AISLAMIENTO);
    f.temperatura = t.paso({
      id: 'Ft', titulo: 'Factor por temperatura del terreno', simbolo: 'F_\\theta',
      formula: '\\sqrt{\\dfrac{\\theta_{max}-\\theta_t}{\\theta_{max}-\\theta_{ref}}}',
      sustitucion: `\\sqrt{\\dfrac{${thMax}-${tex(d.temperaturaAmbiente)}}{${thMax}-${th0}}}`,
      valor: Math.sqrt(Math.max(0, (thMax - d.temperaturaAmbiente) / (thMax - th0))), unidad: '',
      referencia: 'ITC-BT-07, Tabla 6 (expresión equivalente)',
    });
    t.aviso('verificar', 'El factor por temperatura del terreno se calcula con la expresión √((θmax−θ)/(θmax−25)), que reproduce la Tabla 6 de la ITC-BT-07. VERIFICAR.', 'ITC-BT-07, Tabla 6');

    const res = interpolar(FACTOR_RESISTIVIDAD_ITC_BT_07.datos, d.resistividadTermica);
    t.usarTabla(FACTOR_RESISTIVIDAD_ITC_BT_07);
    if (res.fueraDeRango) t.aviso('advertencia', 'Resistividad térmica fuera del rango tabulado: se toma el valor extremo.');
    f.resistividad = t.paso({ id: 'Fr', titulo: 'Factor por resistividad térmica del terreno', simbolo: 'F_\\rho', formula: '',
      sustitucion: `\\rho_T = ${tex(d.resistividadTermica)}\\ \\mathrm{K\\cdot m/W}`, valor: res.valor, unidad: '',
      referencia: referenciaDe(FACTOR_RESISTIVIDAD_ITC_BT_07), ...(res.interpolado ? { nota: 'Interpolado linealmente' } : {}) });

    const prof = interpolar(FACTOR_PROFUNDIDAD_ITC_BT_07.datos, d.profundidad);
    t.usarTabla(FACTOR_PROFUNDIDAD_ITC_BT_07);
    f.profundidad = t.paso({ id: 'Fp', titulo: 'Factor por profundidad', simbolo: 'F_p', formula: '',
      sustitucion: `h = ${tex(d.profundidad)}\\ \\mathrm{m}`, valor: prof.valor, unidad: '',
      referencia: referenciaDe(FACTOR_PROFUNDIDAD_ITC_BT_07), ...(prof.interpolado ? { nota: 'Interpolado linealmente' } : {}) });

    if (d.agrupamiento.circuitos > 1) {
      const seps = Object.keys(FACTOR_AGRUPAMIENTO_ITC_BT_07.datos).map(Number).sort((a, b) => a - b);
      // separación conservadora: la tabulada inmediatamente inferior
      const sep = [...seps].reverse().find((s) => s <= d.agrupamiento.separacion + 1e-9) ?? 0;
      const fila = FACTOR_AGRUPAMIENTO_ITC_BT_07.datos[sep]!;
      const g = escalonSuperior(fila, d.agrupamiento.circuitos);
      t.usarTabla(FACTOR_AGRUPAMIENTO_ITC_BT_07);
      if (g.fueraDeRango) t.aviso('advertencia', 'Número de ternas superior al tabulado: se toma el último factor de la tabla.');
      f.agrupamiento = t.paso({ id: 'Fg', titulo: 'Factor por agrupamiento de ternas', simbolo: 'F_g', formula: '',
        sustitucion: `n = ${d.agrupamiento.circuitos},\\ d = ${tex(sep)}\\ \\mathrm{m}`, valor: g.valor, unidad: '',
        referencia: referenciaDe(FACTOR_AGRUPAMIENTO_ITC_BT_07) });
    }
    if (d.bajoTubo) {
      t.usarTabla(FACTOR_BAJO_TUBO_ITC_BT_07);
      f.bajoTubo = t.paso({ id: 'Ftubo', titulo: 'Factor por instalación bajo tubo', simbolo: 'F_{tubo}', formula: '',
        valor: FACTOR_BAJO_TUBO_ITC_BT_07.datos.factor, unidad: '', referencia: referenciaDe(FACTOR_BAJO_TUBO_ITC_BT_07) });
    }
  } else {
    const temp = interpolar(FACTOR_TEMPERATURA_AIRE.datos[d.aislamiento], d.temperaturaAmbiente);
    t.usarTabla(FACTOR_TEMPERATURA_AIRE);
    if (temp.fueraDeRango) t.aviso('advertencia', 'Temperatura ambiente fuera del rango tabulado: se toma el valor extremo.');
    f.temperatura = t.paso({ id: 'Ft', titulo: 'Factor por temperatura del aire', simbolo: 'F_\\theta', formula: '',
      sustitucion: `\\theta_a = ${tex(d.temperaturaAmbiente)}\\ ^{\\circ}\\mathrm{C},\\ ${d.aislamiento}`, valor: temp.valor, unidad: '',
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
  const nombres = d.metodo === 'enterrado' ? 'F_\\theta\\cdot F_\\rho\\cdot F_p\\cdot F_g\\cdot F_{tubo}\\cdot F_{ad}' : 'F_\\theta\\cdot F_g\\cdot F_{ad}';
  const vals = d.metodo === 'enterrado'
    ? [f.temperatura, f.resistividad, f.profundidad, f.agrupamiento, f.bajoTubo, f.adicional]
    : [f.temperatura, f.agrupamiento, f.adicional];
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
  const iz0 = izTabla(d.material, d.aislamiento, d.metodo, d.conductoresCargados, d.seccion);
  if (!tabla || iz0 === undefined) {
    throw new Error(`No hay intensidad admisible tabulada para ${d.material} ${d.aislamiento}, método ${d.metodo}, ${d.seccion} mm²`);
  }
  t.usarTabla(tabla);
  t.paso({ id: 'Iz0', titulo: 'Intensidad admisible de tabla', simbolo: 'I_{z0}', formula: '',
    sustitucion: `\\text{${d.material} ${d.aislamiento}},\\ ${d.metodo === 'enterrado' ? '\\text{enterrado}' : '\\text{método }' + d.metodo},\\ ${d.conductoresCargados}\\ \\text{cargados},\\ ${tex(d.seccion)}\\ \\mathrm{mm^2}`,
    valor: iz0, unidad: 'A', referencia: referenciaDe(tabla) });
  if (d.metodo === 'enterrado' && d.conductoresCargados === 2) {
    t.aviso('info', 'La tabla de la ITC-BT-07 corresponde a una terna (3 conductores cargados); para circuitos monofásicos el resultado queda del lado de la seguridad.');
  }
  const factores = t.incorporar(factoresDesdeDatos(d));
  const iz = t.paso({ id: 'Iz', titulo: 'Intensidad admisible corregida', simbolo: 'I_z', formula: 'I_{z0}\\cdot K',
    sustitucion: `${tex(iz0)}\\cdot ${tex(factores.total, 4)}`, valor: iz0 * factores.total, unidad: 'A' });
  return t.resultado({ iz0, factores, iz });
}

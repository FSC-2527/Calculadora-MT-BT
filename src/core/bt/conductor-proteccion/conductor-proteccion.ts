import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { aislamiento, exigir, material, positivo } from '../../comun/validacion';
import { normalizadoSuperior } from '../../comun/tablas';
import { PROPIEDADES_MATERIAL, SECCIONES_NORMALIZADAS } from '../../../data/normativa/comun/conductores';
import { EQUIPOTENCIAL, K_CONDUCTOR_PROTECCION, NEUTRO_LGA, SECCION_PE } from '../../../data/normativa/bt/conductores-proteccion';
import { NEUTRO_ITC_BT_07 } from '../../../data/normativa/bt/itc-bt-07';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO BT-6 — Conductor de protección, neutro y equipotencial.
 *
 * PE (ITC-BT-18 tabla 2): S ≤ 16 → Sp = S ; 16 < S ≤ 35 → 16 ; S > 35 → S/2.
 * Si el PE es de distinto material: Sp' = Sp·ρPE/ρfase (conductancia equivalente).
 * Comprobación adiabática opcional (UNE-HD 60364-5-54 543.1.2): S ≥ √(I²·t)/k.
 * Neutro: interior = fase (ITC-BT-19 2.2.2); LGA ITC-BT-14 tabla 1; red subterránea ITC-BT-07 tabla 1.
 */

export const TIPOS_PE = ['en-cable', 'separado-protegido', 'separado-sin-proteccion'] as const;
export const ETIQUETAS_PE: Record<(typeof TIPOS_PE)[number], string> = {
  'en-cable': 'Forma parte del cable / misma canalización',
  'separado-protegido': 'Separado, con protección mecánica',
  'separado-sin-proteccion': 'Separado, sin protección mecánica',
};
export const INSTALACIONES_NEUTRO = ['interior', 'lga', 'distribucion'] as const;
export const ETIQUETAS_NEUTRO: Record<(typeof INSTALACIONES_NEUTRO)[number], string> = {
  interior: 'Instalación interior (ITC-BT-19)',
  lga: 'Línea general de alimentación (ITC-BT-14)',
  distribucion: 'Red subterránea de distribución (ITC-BT-07)',
};

export const esquemaConductorProteccion = z.object({
  seccionFase: positivo('Sección de fase'),
  materialFase: material.default('Cu'),
  materialPE: material.default('Cu'),
  tipoPE: z.enum(TIPOS_PE).default('en-cable'),
  instalacion: z.enum(INSTALACIONES_NEUTRO).default('interior'),
  aislamiento: aislamiento.default('XLPE'),
  /** Comprobación adiabática opcional. */
  Ik: positivo('Intensidad de defecto Ik').optional(),
  t: positivo('Tiempo de desconexión t').optional(),
  /** Sección de PE realmente prevista (opcional, para comprobar). */
  seccionPEProyecto: positivo('Sección de PE prevista').optional(),
});

export type EntradaConductorProteccion = z.input<typeof esquemaConductorProteccion>;
export interface SalidaConductorProteccion {
  seccionPE: number;
  seccionPEAdiabatica?: number;
  seccionNeutro: number;
  seccionEquipotencial: number;
  tuboLGA?: number;
}

const normalizada = (x: number) => normalizadoSuperior(SECCIONES_NORMALIZADAS.datos, x) ?? x;

export function calcularConductorProteccion(entrada: EntradaConductorProteccion): Resultado<SalidaConductorProteccion> {
  const d = exigir(esquemaConductorProteccion, entrada);
  const t = new Traza();
  const S = d.seccionFase;
  const refPE = referenciaDe(SECCION_PE);
  t.usarTabla(SECCION_PE);

  // 1. Regla de la tabla 2
  const tramo = SECCION_PE.datos.tramos.find((x) => S <= x.hasta)!;
  const spTabla = tramo.regla === 'S' ? S : tramo.regla === '16' ? 16 : S / 2;
  const formula = tramo.regla === 'S' ? 'S \\;(S \\le 16)' : tramo.regla === '16' ? '16 \\;(16 < S \\le 35)' : 'S/2 \\;(S > 35)';
  let sp = t.paso({ id: 'SpTabla', titulo: 'Sección mínima del PE (mismo material)', simbolo: 'S_p', formula,
    sustitucion: tramo.regla === 'S/2' ? `${tex(S)}/2` : tex(spTabla), valor: spTabla, unidad: 'mm²', referencia: refPE });

  // 2. Material distinto → conductancia equivalente
  if (d.materialPE !== d.materialFase) {
    t.usarTabla(PROPIEDADES_MATERIAL);
    const rF = PROPIEDADES_MATERIAL.datos[d.materialFase].rho20;
    const rP = PROPIEDADES_MATERIAL.datos[d.materialPE].rho20;
    sp = t.paso({ id: 'SpEquiv', titulo: 'Sección de conductancia equivalente', simbolo: "S_p'", formula: 'S_p\\cdot\\rho_{PE}/\\rho_{fase}',
      sustitucion: `${tex(spTabla)}\\cdot ${tex(rP, 4)}/${tex(rF, 4)}`, valor: spTabla * rP / rF, unidad: 'mm²', referencia: refPE });
  }

  // 3. Mínimos si el PE no forma parte de la canalización
  if (d.tipoPE !== 'en-cable') {
    const min = d.tipoPE === 'separado-protegido' ? SECCION_PE.datos.minimoSeparadoProtegido : SECCION_PE.datos.minimoSeparadoSinProteccion;
    if (d.materialPE !== 'Cu') t.aviso('advertencia', 'Un PE que no forma parte de la canalización debe ser de cobre según ITC-BT-18 ap. 3.4.', refPE);
    if (sp < min) {
      sp = t.paso({ id: 'SpMin', titulo: 'Mínimo para PE separado de la canalización', simbolo: 'S_{p,min}', formula: '',
        valor: min, unidad: 'mm²', referencia: refPE, nota: ETIQUETAS_PE[d.tipoPE] });
    }
  }

  let seccionPE = normalizada(sp);
  t.paso({ id: 'Sp', titulo: 'Sección de PE normalizada', simbolo: 'S_{PE}', formula: '\\text{normalizada} \\ge S_p',
    valor: seccionPE, unidad: 'mm²', referencia: refPE });

  // 4. Comprobación adiabática
  let seccionPEAdiabatica: number | undefined;
  if (d.Ik !== undefined && d.t !== undefined) {
    t.usarTabla(K_CONDUCTOR_PROTECCION);
    const k = K_CONDUCTOR_PROTECCION.datos[d.tipoPE === 'en-cable' ? 'enCable' : 'separado'][d.materialPE][d.aislamiento];
    if (d.t > 5) t.aviso('advertencia', 'La fórmula adiabática solo es aplicable para tiempos de desconexión ≤ 5 s.', referenciaDe(K_CONDUCTOR_PROTECCION));
    const sAd = t.paso({ id: 'SpAd', titulo: 'Sección mínima por solicitación térmica', simbolo: 'S_{ad}', formula: '\\sqrt{I^2\\cdot t}/k',
      sustitucion: `\\sqrt{${tex(d.Ik)}^2\\cdot ${tex(d.t)}}/${tex(k)}`, valor: Math.sqrt(d.Ik ** 2 * d.t) / k, unidad: 'mm²',
      referencia: 'UNE-HD 60364-5-54 ap. 543.1.2' });
    seccionPEAdiabatica = sAd;
    t.comprobar({ id: 'adiabatica', descripcion: 'PE resiste térmicamente el defecto', expresion: 'S_{PE} \\ge \\sqrt{I^2 t}/k',
      valor: seccionPE, operador: '>=', limite: sAd, unidad: 'mm²', referencia: 'UNE-HD 60364-5-54 ap. 543.1.2' });
  } else if (d.Ik !== undefined || d.t !== undefined) {
    t.aviso('info', 'Para la comprobación adiabática indique a la vez Ik y t.');
  }

  if (d.seccionPEProyecto !== undefined) {
    t.comprobar({ id: 'proyecto', descripcion: 'Sección de PE prevista suficiente', expresion: 'S_{PE,proy} \\ge S_{PE,min}',
      valor: d.seccionPEProyecto, operador: '>=', limite: Math.max(seccionPE, seccionPEAdiabatica ?? 0), unidad: 'mm²', referencia: refPE });
    seccionPE = Math.max(seccionPE, d.seccionPEProyecto);
  }

  // 5. Neutro
  let seccionNeutro = S;
  let tuboLGA: number | undefined;
  if (d.instalacion === 'interior') {
    t.paso({ id: 'Sn', titulo: 'Sección del neutro', simbolo: 'S_N', formula: 'S', sustitucion: tex(S), valor: S, unidad: 'mm²',
      referencia: 'ITC-BT-19 ap. 2.2.2', nota: 'Igual a la de fase salvo justificación (cargas equilibradas sin armónicos).' });
  } else if (d.instalacion === 'lga') {
    t.usarTabla(NEUTRO_LGA);
    const minFase = d.materialFase === 'Cu' ? 10 : 16;
    t.comprobar({ id: 'SminLGA', descripcion: 'Sección mínima de fase de la LGA', expresion: `S \\ge ${minFase}`,
      valor: S, operador: '>=', limite: minFase, unidad: 'mm²', referencia: 'ITC-BT-14 ap. 3' });
    const filas = NEUTRO_LGA.datos.filas.filter((f) => !f.material || f.material === d.materialFase);
    const fila = filas.find((f) => f.fase >= S - 1e-9);
    if (!fila) throw new Error(`Sección de fase fuera de la tabla 1 de la ITC-BT-14 (máx. ${filas[filas.length - 1]!.fase} mm²)`);
    if (fila.fase !== S) t.aviso('info', `Sección no tabulada: se toma la fila de ${formatear(fila.fase)} mm².`);
    seccionNeutro = t.paso({ id: 'Sn', titulo: 'Sección mínima del neutro', simbolo: 'S_N', formula: '', valor: fila.neutro, unidad: 'mm²', referencia: referenciaDe(NEUTRO_LGA) });
    tuboLGA = t.paso({ id: 'tubo', titulo: 'Diámetro exterior mínimo del tubo de la LGA', simbolo: '\\varnothing_{tubo}', formula: '', valor: fila.tubo, unidad: 'mm', referencia: referenciaDe(NEUTRO_LGA) });
  } else {
    t.usarTabla(NEUTRO_ITC_BT_07);
    const tabla = d.materialFase === 'Cu' ? NEUTRO_ITC_BT_07.datos.cu : NEUTRO_ITC_BT_07.datos.al;
    const minFase = d.materialFase === 'Cu' ? 6 : 16;
    t.comprobar({ id: 'SminRed', descripcion: 'Sección mínima de fase de la red', expresion: `S \\ge ${minFase}`,
      valor: S, operador: '>=', limite: minFase, unidad: 'mm²', referencia: 'ITC-BT-07 ap. 1' });
    const clave = Object.keys(tabla).map(Number).sort((a, b) => a - b).find((k) => k >= S - 1e-9);
    if (clave === undefined) throw new Error('Sección de fase fuera de la tabla 1 de la ITC-BT-07');
    seccionNeutro = t.paso({ id: 'Sn', titulo: 'Sección mínima del neutro (red de 4 conductores)', simbolo: 'S_N', formula: '',
      valor: tabla[clave]!, unidad: 'mm²', referencia: referenciaDe(NEUTRO_ITC_BT_07), nota: 'En redes de 2 o 3 conductores el neutro es igual a la fase.' });
  }

  // 6. Equipotencial principal
  t.usarTabla(EQUIPOTENCIAL);
  const eq = normalizada(Math.max(seccionPE * EQUIPOTENCIAL.datos.fraccionPE, EQUIPOTENCIAL.datos.minimo));
  t.paso({ id: 'Seq', titulo: 'Conductor principal de equipotencialidad', simbolo: 'S_{eq}', formula: '\\max(S_{PE}/2;\\;6)',
    sustitucion: `\\max(${tex(seccionPE)}/2;\\;6)`, valor: eq, unidad: 'mm²', referencia: referenciaDe(EQUIPOTENCIAL),
    nota: 'S_PE tomada como la mayor de la instalación si este circuito es el de mayor sección.' });

  return t.resultado({ seccionPE, ...(seccionPEAdiabatica !== undefined ? { seccionPEAdiabatica } : {}), seccionNeutro, seccionEquipotencial: eq,
    ...(tuboLGA !== undefined ? { tuboLGA } : {}) });
}

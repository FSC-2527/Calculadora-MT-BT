import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { aislamiento, exigir, material, positivo } from '../../comun/validacion';
import { normalizadoSuperior } from '../../comun/tablas';
import { referenciaDe } from '../../../data/normativa/esquema';
import {
  CALIBRES_NORMALIZADOS, DISPARO_MAGNETICO_PIA, FACTOR_I2, FUSIBLE_GG_I5S, TOLERANCIA_MAGNETICO_IA,
  type TipoDispositivo,
} from '../../../data/normativa/bt/protecciones';
import { COEFICIENTE_K } from '../../../data/normativa/comun/conductores';

/**
 * MÓDULO BT-5 — Protecciones contra sobreintensidades.
 *
 * Sobrecarga (UNE-HD 60364-4-43 ap. 433.1, ITC-BT-22):  Ib ≤ In ≤ Iz  y  I2 ≤ 1,45·Iz
 * Cortocircuito (ap. 434.5):
 *   - Poder de corte ≥ Icc máxima en el punto de instalación.
 *   - La Icc mínima al final de la línea debe provocar el disparo:
 *       PIA: Icc,min ≥ (5, 10, 20)·In para curvas B, C, D (UNE-EN 60898-1)
 *       Interruptor industrial: Icc,min ≥ Im·(1 + tolerancia)
 *       Fusible gG: Icc,min ≥ If(5 s)
 *   - Solicitación térmica del cable: I²·t ≤ k²·S².
 */

export const TIPOS_DISPOSITIVO = ['PIA', 'IA-industrial', 'fusible-gG'] as const;
export const ETIQUETAS_DISPOSITIVO: Record<TipoDispositivo, string> = {
  PIA: 'Interruptor automático modular (PIA, UNE-EN 60898-1)',
  'IA-industrial': 'Interruptor automático industrial (UNE-EN 60947-2)',
  'fusible-gG': 'Fusible gG (UNE-EN 60269)',
};

export const esquemaProtecciones = z
  .object({
    tipo: z.enum(TIPOS_DISPOSITIVO),
    Ib: positivo('Intensidad de diseño Ib'),
    In: positivo('Intensidad asignada In'),
    /** Regulación térmica (interruptores industriales); si se omite, Ir = In. */
    Ir: positivo('Regulación térmica Ir').optional(),
    Iz: positivo('Intensidad admisible Iz'),
    curva: z.enum(['B', 'C', 'D']).optional(),
    /** Regulación del disparo instantáneo (A), interruptores industriales. */
    Im: positivo('Regulación magnética Im').optional(),
    /** Poder de corte (Icn o Icu) en A. */
    poderCorte: positivo('Poder de corte').optional(),
    /** Icc máxima en el punto de instalación (A). */
    IkMax: positivo('Icc máxima').optional(),
    /** Icc mínima al final de la línea protegida (A). */
    IkMin: positivo('Icc mínima').optional(),
    /** Datos del cable para la comprobación térmica. */
    cable: z.object({ material, aislamiento, seccion: positivo('Sección') }).optional(),
    /** Tiempo de despeje del dispositivo para IkMin (s), si se conoce. */
    tiempoDespeje: positivo('Tiempo de despeje').optional(),
    /** Energía específica pasante I²t del dispositivo para IkMax (A²·s), dato del fabricante. */
    energiaPasante: positivo('I²t pasante').optional(),
  })
  .superRefine((d, ctx) => {
    if (d.tipo === 'PIA' && !d.curva) ctx.addIssue({ code: 'custom', path: ['curva'], message: 'Indique la curva del PIA (B, C o D)' });
    if (d.tipo === 'IA-industrial' && d.IkMin !== undefined && d.Im === undefined) {
      ctx.addIssue({ code: 'custom', path: ['Im'], message: 'Indique la regulación magnética Im para comprobar la Icc mínima' });
    }
    if (d.Ir !== undefined && d.Ir > d.In) ctx.addIssue({ code: 'custom', path: ['Ir'], message: 'Ir no puede superar In' });
  });

export type EntradaProtecciones = z.input<typeof esquemaProtecciones>;

export interface SalidaProtecciones {
  /** Intensidad de regulación usada en la comprobación de sobrecarga (Ir o In). */
  Iajuste: number;
  I2: number;
  /** Intensidad que asegura el disparo/fusión en el tiempo de referencia (A). */
  Idisparo?: number;
  /** Tiempo máximo admisible por el cable para IkMin y IkMax (s). */
  tAdmIkMin?: number;
  tAdmIkMax?: number;
  /** Calibre normalizado mínimo ≥ Ib. */
  calibreSugerido?: number;
}

export function factorI2(tipo: TipoDispositivo, In: number): number {
  const f = FACTOR_I2.datos;
  if (tipo === 'PIA') return f.PIA;
  if (tipo === 'IA-industrial') return f['IA-industrial'];
  return f['fusible-gG'].find((x) => In <= x.hasta)!.factor;
}

/** Intensidad de fusión en 5 s de un fusible gG (interpolación conservadora: calibre tabulado superior). */
export function fusibleI5s(In: number): number | undefined {
  const tabla = FUSIBLE_GG_I5S.datos;
  const k = normalizadoSuperior(Object.keys(tabla).map(Number), In);
  return k === undefined ? undefined : tabla[k];
}

export function calcularProtecciones(entrada: EntradaProtecciones): Resultado<SalidaProtecciones> {
  const d = exigir(esquemaProtecciones, entrada);
  const t = new Traza();
  const Ia = d.Ir ?? d.In;
  const sIa = d.Ir !== undefined ? 'I_r' : 'I_n';
  const refSobrecarga = 'UNE-HD 60364-4-43 ap. 433.1 (ITC-BT-22)';
  const refCc = 'UNE-HD 60364-4-43 ap. 434.5 (ITC-BT-22)';

  // ---- Calibre sugerido
  t.usarTabla(CALIBRES_NORMALIZADOS);
  const calibre = normalizadoSuperior(CALIBRES_NORMALIZADOS.datos[d.tipo], d.Ib);
  if (calibre !== undefined && calibre !== d.In) {
    t.aviso('info', `Calibre normalizado mínimo para Ib = ${formatear(d.Ib)} A: ${calibre} A.`);
  }

  // ---- Sobrecarga
  t.comprobar({ id: 'IbIn', descripcion: 'Intensidad de diseño no superior a la asignada', expresion: `I_b \\le ${sIa}`,
    valor: d.Ib, operador: '<=', limite: Ia, unidad: 'A', referencia: refSobrecarga });
  t.comprobar({ id: 'InIz', descripcion: 'Intensidad asignada no superior a la admisible del cable', expresion: `${sIa} \\le I_z`,
    valor: Ia, operador: '<=', limite: d.Iz, unidad: 'A', referencia: refSobrecarga });
  t.usarTabla(FACTOR_I2);
  const f2 = factorI2(d.tipo, Ia);
  const I2 = t.paso({ id: 'I2', titulo: 'Intensidad convencional de funcionamiento', simbolo: 'I_2', formula: `${tex(f2)}\\cdot ${sIa}`,
    sustitucion: `${tex(f2)}\\cdot ${tex(Ia)}`, valor: f2 * Ia, unidad: 'A', referencia: referenciaDe(FACTOR_I2) });
  t.comprobar({ id: 'I2', descripcion: 'Protección contra sobrecargas', expresion: 'I_2 \\le 1{,}45\\cdot I_z',
    valor: I2, operador: '<=', limite: 1.45 * d.Iz, unidad: 'A', referencia: refSobrecarga });

  const sal: SalidaProtecciones = { Iajuste: Ia, I2, ...(calibre !== undefined ? { calibreSugerido: calibre } : {}) };

  // ---- Poder de corte
  if (d.IkMax !== undefined) {
    if (d.poderCorte !== undefined) {
      t.comprobar({ id: 'PdC', descripcion: 'Poder de corte frente a la Icc máxima', expresion: 'PdC \\ge I\\text{"}_{k,max}',
        valor: d.poderCorte, operador: '>=', limite: d.IkMax, unidad: 'A', referencia: 'UNE-HD 60364-4-43 ap. 434.5.1 (ITC-BT-22 ap. 1.1)' });
    } else {
      t.aviso('advertencia', `Indique el poder de corte del dispositivo: debe ser ≥ ${formatear(d.IkMax / 1000)} kA.`);
    }
  }

  // ---- Cortocircuito mínimo
  if (d.IkMin !== undefined) {
    let Idisp: number | undefined;
    if (d.tipo === 'PIA') {
      t.usarTabla(DISPARO_MAGNETICO_PIA);
      const m = DISPARO_MAGNETICO_PIA.datos[d.curva!].max;
      Idisp = t.paso({ id: 'Idisp', titulo: `Disparo instantáneo asegurado (curva ${d.curva})`, simbolo: 'I_{a}', formula: `${m}\\cdot I_n`,
        sustitucion: `${m}\\cdot ${tex(d.In)}`, valor: m * d.In, unidad: 'A', referencia: referenciaDe(DISPARO_MAGNETICO_PIA) });
    } else if (d.tipo === 'IA-industrial') {
      t.usarTabla(TOLERANCIA_MAGNETICO_IA);
      const tol = TOLERANCIA_MAGNETICO_IA.datos.tolerancia;
      Idisp = t.paso({ id: 'Idisp', titulo: 'Disparo instantáneo asegurado (Im + tolerancia)', simbolo: 'I_{a}', formula: 'I_m\\cdot(1 + tol)',
        sustitucion: `${tex(d.Im!)}\\cdot(1 + ${tex(tol)})`, valor: d.Im! * (1 + tol), unidad: 'A', referencia: referenciaDe(TOLERANCIA_MAGNETICO_IA) });
    } else {
      t.usarTabla(FUSIBLE_GG_I5S);
      const i5 = fusibleI5s(d.In);
      if (i5 === undefined) {
        t.aviso('advertencia', `No hay dato de fusión en 5 s para un fusible gG de ${d.In} A; compruebe con la curva del fabricante.`);
      } else {
        Idisp = t.paso({ id: 'Idisp', titulo: 'Intensidad de fusión en 5 s del fusible gG', simbolo: 'I_{f,5s}', formula: '',
          sustitucion: `I_n = ${tex(d.In)}\\ \\mathrm{A}`, valor: i5, unidad: 'A', referencia: referenciaDe(FUSIBLE_GG_I5S) });
      }
    }
    if (Idisp !== undefined) {
      sal.Idisparo = Idisp;
      t.comprobar({ id: 'IkMin', descripcion: 'La Icc mínima provoca el disparo del dispositivo', expresion: 'I\\text{"}_{k,min} \\ge I_a',
        valor: d.IkMin, operador: '>=', limite: Idisp, unidad: 'A', referencia: refCc });
      if (d.IkMin < Idisp) {
        const In_max = d.tipo === 'PIA' ? d.IkMin / DISPARO_MAGNETICO_PIA.datos[d.curva!].max : undefined;
        t.aviso('advertencia', 'La Icc mínima no garantiza el disparo instantáneo: reduzca el calibre, use una curva más baja, aumente la sección o acorte la línea.'
          + (In_max !== undefined ? ` Con curva ${d.curva}, In ≤ ${formatear(In_max)} A.` : ''));
      }
    }
  }

  // ---- Solicitación térmica del cable
  if (d.cable) {
    t.usarTabla(COEFICIENTE_K);
    const k = COEFICIENTE_K.datos[d.cable.material][d.cable.aislamiento];
    const S = d.cable.seccion;
    const k2S2 = t.paso({ id: 'k2S2', titulo: 'Energía admisible por el cable', simbolo: 'k^2 S^2', formula: 'k^2\\cdot S^2',
      sustitucion: `${k}^2\\cdot ${tex(S)}^2`, valor: k * k * S * S, unidad: 'A²·s', referencia: referenciaDe(COEFICIENTE_K) });
    if (d.IkMin !== undefined) {
      sal.tAdmIkMin = t.paso({ id: 'tAdmMin', titulo: 'Tiempo máximo admisible con la Icc mínima', simbolo: 't_{adm}(I_{k,min})',
        formula: '\\left(\\dfrac{k\\cdot S}{I\\text{"}_{k,min}}\\right)^2', sustitucion: `\\left(\\dfrac{${k}\\cdot ${tex(S)}}{${tex(d.IkMin)}}\\right)^2`,
        valor: k2S2 / d.IkMin ** 2, unidad: 's', referencia: 'UNE-HD 60364-4-43 ap. 434.5.2' });
      if (d.tiempoDespeje !== undefined) {
        t.comprobar({ id: 'tDesp', descripcion: 'Tiempo de despeje con Icc mínima ≤ tiempo admisible del cable', expresion: 't \\le t_{adm}',
          valor: d.tiempoDespeje, operador: '<=', limite: sal.tAdmIkMin, unidad: 's', referencia: 'UNE-HD 60364-4-43 ap. 434.5.2' });
      } else if (d.tipo === 'fusible-gG' && sal.tAdmIkMin < 5) {
        t.aviso('advertencia', `El cable sólo admite ${formatear(sal.tAdmIkMin)} s con la Icc mínima: compruebe en la curva del fusible que funde antes.`);
      }
    }
    if (d.IkMax !== undefined) {
      sal.tAdmIkMax = t.paso({ id: 'tAdmMax', titulo: 'Tiempo máximo admisible con la Icc máxima', simbolo: 't_{adm}(I_{k,max})',
        formula: '\\left(\\dfrac{k\\cdot S}{I\\text{"}_{k,max}}\\right)^2', sustitucion: `\\left(\\dfrac{${k}\\cdot ${tex(S)}}{${tex(d.IkMax)}}\\right)^2`,
        valor: k2S2 / d.IkMax ** 2, unidad: 's', referencia: 'UNE-HD 60364-4-43 ap. 434.5.2' });
      if (d.energiaPasante !== undefined) {
        t.comprobar({ id: 'I2t', descripcion: 'Energía pasante del dispositivo ≤ energía admisible del cable', expresion: 'I^2t \\le k^2 S^2',
          valor: d.energiaPasante, operador: '<=', limite: k2S2, unidad: 'A²·s', referencia: 'UNE-HD 60364-4-43 ap. 434.5.2' });
      } else if (sal.tAdmIkMax < 0.1) {
        t.aviso('advertencia', 'El tiempo admisible con la Icc máxima es < 0,1 s: compruebe la energía pasante (I²t) del dispositivo con los datos del fabricante.', 'UNE-HD 60364-4-43 ap. 434.5.2');
      }
    }
  }

  return t.resultado(sal);
}

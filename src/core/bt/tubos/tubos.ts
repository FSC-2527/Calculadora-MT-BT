import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, positivo } from '../../comun/validacion';
import { DIAMETRO_INTERIOR_TUBO, TUBOS_ITC_BT_21, type TipoCanalizacion } from '../../../data/normativa/bt/itc-bt-21';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO BT-10 — Diámetro de tubos (ITC-BT-21).
 *
 * Conductores iguales dentro de la tabla → diámetro exterior de tablas 2, 5, 7 o 9.
 * En otro caso: sección interior ≥ f·Σ(π·d²/4), f = 2,5 / 3 / 4 → d_int ≥ √(f·Σd²).
 */

export const CANALIZACIONES = ['superficie', 'empotrada', 'aire', 'enterrada'] as const satisfies readonly TipoCanalizacion[];

export const esquemaTubos = z.object({
  canalizacion: z.enum(CANALIZACIONES).default('empotrada'),
  grupos: z.array(z.object({
    seccion: positivo('Sección'),
    cantidad: z.number().int({ error: 'Nº de conductores: entero' }).min(1, { error: 'Nº de conductores mínimo 1' }),
    /** Diámetro exterior del conductor aislado (mm), necesario fuera de tabla. */
    diametro: positivo('Diámetro exterior del cable').optional(),
  })).min(1, { error: 'Añada al menos un grupo de conductores' }),
  /** Diámetro interior real del tubo elegido (mm), opcional. */
  diametroInteriorTubo: positivo('Diámetro interior del tubo').optional(),
});

export type EntradaTubos = z.input<typeof esquemaTubos>;
export interface SalidaTubos {
  metodo: 'tabla' | 'superficie';
  diametroExterior?: number;
  diametroInteriorMinimo?: number;
}

export function calcularTubos(entrada: EntradaTubos): Resultado<SalidaTubos> {
  const d = exigir(esquemaTubos, entrada);
  const t = new Traza();
  const tabla = TUBOS_ITC_BT_21.datos[d.canalizacion];
  const ref = `ITC-BT-21, ${tabla.apartado}`;
  t.usarTabla(TUBOS_ITC_BT_21);

  const n = d.grupos.reduce((s, g) => s + g.cantidad, 0);
  const iguales = new Set(d.grupos.map((g) => g.seccion)).size === 1;

  if (iguales) {
    const S = d.grupos[0]!.seccion;
    const fila = tabla.filas[S];
    const enterrada = d.canalizacion === 'enterrada';
    const col = enterrada ? (n <= 6 ? 0 : n - 6) : n - 1;
    const D = fila && col >= 0 && col < tabla.columnas.length ? fila[col] : undefined;
    if (D != null) {
      t.paso({ id: 'D', titulo: `Diámetro exterior mínimo (${n} conductores de ${formatear(S)} mm²)`, simbolo: '\\varnothing_{ext}', formula: '',
        valor: D, unidad: 'mm', referencia: ref, nota: tabla.etiqueta });
      if (d.diametroInteriorTubo !== undefined) t.aviso('info', 'Con tabla aplicable el diámetro interior introducido no se usa.');
      return t.resultado({ metodo: 'tabla', diametroExterior: D });
    }
    t.aviso('info', fila ? 'Número de conductores fuera de la tabla: se aplica el método de superficies.' : `Sección ${formatear(S)} mm² no tabulada para esta canalización: método de superficies.`, ref);
  } else {
    t.aviso('info', 'Conductores de secciones distintas: se aplica el método de superficies.', ref);
  }

  // Método de superficies
  const sinDiametro = d.grupos.filter((g) => g.diametro === undefined);
  if (sinDiametro.length) {
    throw new Error(`Fuera de tabla: indique el diámetro exterior de los cables de ${sinDiametro.map((g) => formatear(g.seccion)).join(', ')} mm²`);
  }
  const sumaD2 = d.grupos.reduce((s, g) => s + g.cantidad * g.diametro! ** 2, 0);
  const Socup = t.paso({ id: 'Socup', titulo: 'Sección ocupada por los conductores', simbolo: 'S_c', formula: '\\sum n_i\\,\\pi d_i^2/4',
    sustitucion: d.grupos.map((g) => `${g.cantidad}\\cdot\\pi\\cdot ${tex(g.diametro!)}^2/4`).join('+'), valor: (Math.PI * sumaD2) / 4, unidad: 'mm²' });
  const Sint = t.paso({ id: 'Sint', titulo: 'Sección interior mínima del tubo', simbolo: 'S_{int}', formula: `${tex(tabla.factor)}\\cdot S_c`,
    sustitucion: `${tex(tabla.factor)}\\cdot ${tex(Socup)}`, valor: tabla.factor * Socup, unidad: 'mm²', referencia: ref });
  const dint = t.paso({ id: 'dint', titulo: 'Diámetro interior mínimo', simbolo: 'd_{int}', formula: '\\sqrt{4\\cdot S_{int}/\\pi}',
    sustitucion: `\\sqrt{4\\cdot ${tex(Sint)}/\\pi}`, valor: Math.sqrt((4 * Sint) / Math.PI), unidad: 'mm' });

  if (d.diametroInteriorTubo !== undefined) {
    t.comprobar({ id: 'dint', descripcion: 'Diámetro interior del tubo suficiente', expresion: 'd_{int,tubo} \\ge d_{int,min}',
      valor: d.diametroInteriorTubo, operador: '>=', limite: dint, unidad: 'mm', referencia: ref });
    return t.resultado({ metodo: 'superficie', diametroInteriorMinimo: dint });
  }
  t.usarTabla(DIAMETRO_INTERIOR_TUBO);
  const clave = Object.entries(DIAMETRO_INTERIOR_TUBO.datos).map(([k, v]) => [Number(k), v] as const)
    .sort((a, b) => a[0] - b[0]).find(([, v]) => v >= dint - 1e-9);
  if (!clave) {
    t.aviso('advertencia', 'Ningún tubo de la serie cargada tiene el interior necesario: divida los conductores en varios tubos.');
    return t.resultado({ metodo: 'superficie', diametroInteriorMinimo: dint });
  }
  t.paso({ id: 'D', titulo: 'Diámetro exterior sugerido', simbolo: '\\varnothing_{ext}', formula: '', valor: clave[0], unidad: 'mm',
    referencia: referenciaDe(DIAMETRO_INTERIOR_TUBO), nota: `Interior aproximado ${formatear(clave[1])} mm` });
  return t.resultado({ metodo: 'superficie', diametroInteriorMinimo: dint, diametroExterior: clave[0] });
}

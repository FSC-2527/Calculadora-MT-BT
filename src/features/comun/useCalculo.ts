import { useCallback, useState } from 'react';
import { useEstadoObjeto, useRegistro } from './registro';
import type { z } from 'zod';
import type { Resultado } from '../../core/comun/tipos';
import { validar } from '../../core/comun/validacion';
import { parsearNumero } from '../../core/comun/formato';
import { aBase, type Magnitud, type UnidadDe } from '../../core/comun/unidades';

const entradas = new WeakMap<object, unknown>();

/** Entrada validada con la que se obtuvo un resultado (para la memoria exportada). */
export function entradaDe(r: object): unknown {
  return entradas.get(r);
}

/**
 * Enlace entre un formulario y una función del motor: valida con el esquema
 * Zod del módulo, muestra errores por campo y ejecuta el cálculo.
 * No contiene lógica de cálculo.
 */
export function useCalculo<S extends z.ZodType, O>(esquema: S, fn: (e: z.input<S>) => Resultado<O>) {
  const reg = useRegistro();
  const [resultado, setResultado] = useState<Resultado<O> | null>(() => {
    // Cálculo reabierto desde un proyecto o del historial: se muestra el resultado guardado.
    const o = reg?.origen;
    if (!o) return null;
    entradas.set(o.resultado, o.entrada);
    return o.resultado as Resultado<O>;
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  const calcular = useCallback((entrada: unknown) => {
    const v = validar(esquema, entrada);
    if (!v.ok) {
      setErrores(v.errores);
      setErrorGeneral(v.errores._ ?? 'Revise los datos marcados en rojo.');
      setResultado(null);
      return;
    }
    try {
      const r = fn(entrada as z.input<S>);
      entradas.set(r, v.datos);
      setResultado(r);
      setErrores({});
      setErrorGeneral(null);
    } catch (e) {
      setResultado(null);
      setErrorGeneral(e instanceof Error ? e.message : String(e));
    }
  }, [esquema, fn]);

  return { resultado, errores, errorGeneral, calcular };
}

/** Texto → número (undefined si vacío; NaN si no es un número, para que lo rechace la validación). */
export function num(texto: string | undefined): number | undefined {
  if (texto === undefined || texto.trim() === '') return undefined;
  return parsearNumero(texto);
}

/** Estado de formulario con valores de texto. */
export function useFormulario<T extends Record<string, string>>(inicial: T, clave = 'formulario') {
  const [valores, setValores] = useEstadoObjeto<T>(clave, inicial);
  const set = useCallback(<K extends keyof T>(k: K) => (v: T[K]) => setValores((s) => ({ ...s, [k]: v })), [setValores]);
  return { v: valores, set, setValores };
}

/** Texto con unidad → valor en unidad base (undefined si vacío, NaN si no es número). */
export function numU<M extends Magnitud>(texto: string, magnitud: M, unidad: string): number | undefined {
  const x = num(texto);
  if (x === undefined || Number.isNaN(x)) return x;
  return aBase(magnitud, x, unidad as UnidadDe<M>);
}

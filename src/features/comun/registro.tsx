import { createContext, useContext, useState, type Dispatch, type SetStateAction } from 'react';
import type { CalculoGuardado } from '../../store/proyectos/tipos';

/**
 * Registro del estado de un formulario de cálculo. Lo crea el contenedor de
 * la ruta (ContenedorCalculo) y lo rellenan los hooks `useEstado`,
 * `useFormulario` y `useLista`, de modo que el cálculo puede guardarse en un
 * proyecto y reabrirse exactamente como estaba.
 */
export interface RegistroCalculo {
  ruta: string;
  modulo: string;
  /** Estado actual de los campos (clave → valor), actualizado en cada render. */
  valores: Record<string, unknown>;
  /** Estado inicial restaurado desde un cálculo guardado. */
  inicial: Record<string, unknown> | null;
  /** Cálculo guardado del que procede (si se abrió desde un proyecto o del historial). */
  origen: CalculoGuardado | null;
  /** Si es false no se añade el resultado al historial (p. ej. al restaurar). */
  historial: boolean;
}

export const ContextoRegistro = createContext<RegistroCalculo | null>(null);
export const useRegistro = () => useContext(ContextoRegistro);

/**
 * Igual que `useState`, pero el valor se registra con la clave dada para poder
 * guardarlo y restaurarlo. Las claves deben ser únicas dentro de la página.
 */
export function useEstado<T>(clave: string, inicial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const reg = useContext(ContextoRegistro);
  const [valor, setValor] = useState<T>(() => {
    if (reg?.inicial && clave in reg.inicial) return reg.inicial[clave] as T;
    return typeof inicial === 'function' ? (inicial as () => T)() : inicial;
  });
  // Registro deliberadamente mutable: es un almacén de lectura bajo demanda, no estado de React.
  // oxlint-disable-next-line react/immutability
  if (reg) reg.valores[clave] = valor;
  return [valor, setValor];
}

/** Como `useEstado` para objetos: combina lo guardado con los valores por defecto (campos añadidos en versiones nuevas). */
export function useEstadoObjeto<T extends object>(clave: string, inicial: T): [T, Dispatch<SetStateAction<T>>] {
  const reg = useContext(ContextoRegistro);
  const guardado = reg?.inicial?.[clave];
  return useEstado<T>(clave, () => (guardado && typeof guardado === 'object' ? { ...inicial, ...(guardado as Partial<T>) } : inicial));
}

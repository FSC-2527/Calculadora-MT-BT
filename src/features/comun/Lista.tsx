import { useCallback, type ReactNode } from 'react';
import { useEstado } from './registro';
import { Boton } from '../../components/Campos';

/** Estado de una lista editable de filas con valores de texto. */
export function useLista<T extends Record<string, string>>(inicial: T[], nueva: () => T, clave = 'lista') {
  const [filas, setFilas] = useEstado<T[]>(clave, inicial);
  const actualizar = useCallback(<K extends keyof T>(i: number, k: K) => (v: T[K]) =>
    setFilas((f) => f.map((x, j) => (j === i ? { ...x, [k]: v } : x))), [setFilas]);
  const anadir = useCallback(() => setFilas((f) => [...f, nueva()]), [nueva, setFilas]);
  const quitar = useCallback((i: number) => setFilas((f) => f.filter((_, j) => j !== i)), [setFilas]);
  return { filas, actualizar, anadir, quitar, setFilas };
}

/** Contenedor visual de una fila de lista, con botón de eliminar. */
export function FilaLista({ titulo, onQuitar, children }: { titulo: string; onQuitar?: () => void; children: ReactNode }) {
  return (
    <div className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:col-span-2 sm:grid-cols-2 dark:border-slate-700">
      <div className="flex items-center justify-between sm:col-span-2">
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{titulo}</span>
        {onQuitar && <Boton variante="peligro" onClick={onQuitar}>Quitar</Boton>}
      </div>
      {children}
    </div>
  );
}

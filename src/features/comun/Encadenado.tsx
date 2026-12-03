import { formatear } from '../../core/comun/formato';

/** Valor numérico como texto de formulario (coma decimal, sin separador de miles). */
export const txt = (x: number | undefined, d?: number) => (x === undefined ? '' : formatear(x, d).replace(/\./g, ''));

/** Aviso de datos recibidos de otro cálculo. */
export function Encadenado({ titulo, origen, onQuitar }: { titulo: string; origen: string; onQuitar: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900 sm:col-span-2 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
      <span>🔗 <strong>{titulo}:</strong> {origen}</span>
      <button type="button" onClick={onQuitar} className="text-xs underline">Quitar</button>
    </div>
  );
}

import { Link } from 'react-router-dom';
import type { CalculoGuardado } from '../../store/proyectos/tipos';
import type { Informe } from '../../export/informe';
import { formatear } from '../../core/comun/formato';
import { EtiquetaCumple } from '../../components/PanelResultado';

export const fechaCorta = (iso: string) => new Date(iso).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });

/** Convierte un cálculo guardado en el informe que usan PDF y Excel. */
export function aInforme(c: CalculoGuardado, proyecto?: { nombre: string; autor?: string }): Informe & { nombre: string } {
  return {
    nombre: c.nombre, ruta: c.ruta, titulo: c.modulo, normativa: c.normativa, fecha: new Date(c.fecha),
    ...(proyecto ? { proyecto: proyecto.nombre } : {}), ...(proyecto?.autor ? { autor: proyecto.autor } : {}),
    entrada: c.entrada, principales: c.principales, resultado: c.resultado,
  };
}

/** Descarga un objeto como archivo JSON. */
export function descargarJson(datos: unknown, nombre: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const claseBotonPeq = 'rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800';

/** Tarjeta de un cálculo guardado con sus valores destacados. */
export function TarjetaCalculo({ c, enlace, numero, acciones }: { c: CalculoGuardado; enlace: string; numero?: number; acciones?: React.ReactNode }) {
  const destacados = c.principales.filter((p) => p.valor !== null && p.valor !== undefined).slice(0, 3);
  const verificar = c.resultado.avisos.some((a) => a.nivel === 'verificar');
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Link to={enlace} className="min-w-0 flex-1">
          <p className="font-semibold text-blue-900 hover:underline dark:text-blue-300">{numero !== undefined && `${numero}. `}{c.nombre}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{c.modulo} · {fechaCorta(c.fecha)}</p>
        </Link>
        <div className="flex items-center gap-1">
          {verificar && <span title="Usa valores marcados VERIFICAR" className="rounded-full bg-fuchsia-100 px-2 py-0.5 text-xs font-bold text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-300">VERIFICAR</span>}
          {c.cumple !== null && <EtiquetaCumple cumple={c.cumple} />}
        </div>
      </div>
      {destacados.length > 0 && (
        <p className="mt-1 text-sm text-slate-700 tabular-nums dark:text-slate-300">
          {destacados.map((p) => `${p.etiqueta}: ${formatear(p.valor!, p.decimales)} ${p.unidad}`).join(' · ')}
        </p>
      )}
      {acciones && <div className="mt-2 flex flex-wrap gap-2">{acciones}</div>}
    </li>
  );
}

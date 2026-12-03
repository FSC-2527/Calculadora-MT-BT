/* Los efectos de instantánea e historial dependen a propósito solo del resultado nuevo. */
/* oxlint-disable react/exhaustive-effect-dependencies */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Comprobacion, Resultado } from '../core/comun/tipos';
import { formatear, texMiles, unidadTex } from '../core/comun/formato';
import { Formula } from './Formula';
import { usePagina } from '../features/comun/Pagina';
import { entradaDe } from '../features/comun/useCalculo';
import { usePreferencias } from '../store/preferencias';
import type { Informe } from '../export/informe';
import { useRegistro } from '../features/comun/registro';
import { anadirHistorial, obtenerProyecto, type DatosCalculo } from '../store/proyectos/repositorio';
import { GuardarCalculo } from './GuardarCalculo';
import { limpiarFirma } from '../store/preferencias';

export interface ValorPrincipal {
  etiqueta: string;
  valor: number | null | undefined;
  unidad: string;
  decimales?: number;
  destacado?: boolean;
}

export function EtiquetaCumple({ cumple, grande = false }: { cumple: boolean; grande?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-bold tracking-wide ${grande ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs'} ${cumple
        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
        : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}
    >
      {cumple ? '✓ CUMPLE' : '✗ NO CUMPLE'}
    </span>
  );
}

const simbOp = { '<=': '≤', '<': '<', '>=': '≥', '>': '>' } as const;

function FilaComprobacion({ c }: { c: Comprobacion }) {
  return (
    <li className="flex flex-col gap-1 border-b border-slate-100 py-2 last:border-0 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{c.descripcion}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          <Formula tex={c.expresion} /> · {formatear(c.valor)} {simbOp[c.operador]} {formatear(c.limite)} {c.unidad} · {c.referencia}
        </p>
      </div>
      <EtiquetaCumple cumple={c.cumple} />
    </li>
  );
}

const estiloAviso = {
  info: 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200',
  advertencia: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
  verificar: 'border-fuchsia-300 bg-fuchsia-50 text-fuchsia-900 dark:border-fuchsia-800 dark:bg-fuchsia-950/40 dark:text-fuchsia-200',
} as const;
const iconoAviso = { info: 'ℹ', advertencia: '⚠', verificar: '🔍' } as const;

/** Panel estándar de resultados: valores, comprobaciones, avisos y desarrollo. */
export function PanelResultado<T>({ resultado, principales, extra, acciones }: {
  resultado: Resultado<T>;
  principales: ValorPrincipal[];
  extra?: ReactNode;
  acciones?: ReactNode;
}) {
  const [desarrollo, setDesarrollo] = useState(false);
  const [exportando, setExportando] = useState<'pdf' | 'xlsx' | null>(null);
  const [errorExport, setErrorExport] = useState<string | null>(null);
  const pagina = usePagina();
  const { proyecto: proyectoPref, autor: autorPref, proyectoActivo, firma } = usePreferencias();
  const registro = useRegistro();

  // Instantánea del formulario en el momento del cálculo (lo que se guarda).
  const instantanea = useRef<Record<string, unknown>>({});
  const restaurado = registro?.origen?.resultado === resultado;
  useEffect(() => {
    if (!registro) return;
    instantanea.current = restaurado ? registro.origen!.formulario : structuredClone(registro.valores);
  }, [resultado, registro, restaurado]);

  const datos = useCallback((): DatosCalculo => ({
    ruta: registro?.ruta ?? '', modulo: registro?.modulo ?? pagina.titulo, normativa: pagina.normativa, nombre: registro?.modulo ?? pagina.titulo,
    formulario: instantanea.current, entrada: entradaDe(resultado), principales,
    resultado: resultado as Resultado<unknown>, cumple: resultado.comprobaciones.length ? resultado.cumple : null,
  }), [registro, pagina, resultado, principales]);

  // Cada resultado nuevo se añade al historial (no al reabrir uno guardado).
  useEffect(() => {
    if (!registro || restaurado) return;
    const t = setTimeout(() => { void anadirHistorial(datos()).catch(() => undefined); }, 0);
    return () => clearTimeout(t);
    // Solo al aparecer un resultado nuevo (no al cambiar otras props).
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [resultado]);

  const exportar = async (tipo: 'pdf' | 'xlsx') => {
    // Datos de cabecera: los del proyecto activo, o los de preferencias.
    const pa = registro?.origen?.proyectoId ?? proyectoActivo;
    const p = pa ? await obtenerProyecto(pa).catch(() => undefined) : undefined;
    const proyecto = p?.nombre ?? proyectoPref;
    const autor = p?.autor || autorPref;
    const inf: Informe = {
      titulo: pagina.titulo, normativa: pagina.normativa, fecha: new Date(), ...(registro ? { ruta: registro.ruta } : {}),
      ...(proyecto ? { proyecto } : {}), ...(autor ? { autor } : {}), firma: limpiarFirma(firma),
      entrada: entradaDe(resultado), principales, resultado: resultado as Resultado<unknown>,
    };
    setExportando(tipo);
    setErrorExport(null);
    try {
      if (tipo === 'pdf') await (await import('../export/pdf')).descargarPdf(inf);
      else await (await import('../export/excel')).descargarExcel(inf);
    } catch (e) {
      setErrorExport(`No se pudo generar el archivo: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setExportando(null);
    }
  };
  const hayComprob = resultado.comprobaciones.length > 0;
  return (
    <section aria-live="polite" className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Resultados</h2>
        {hayComprob && <EtiquetaCumple cumple={resultado.cumple} grande />}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {principales.map((p) => (
          <div key={p.etiqueta} className={`rounded-lg p-3 ${p.destacado ? 'bg-blue-50 ring-1 ring-blue-200 dark:bg-blue-950/40 dark:ring-blue-900' : 'bg-slate-50 dark:bg-slate-800/60'}`}>
            <dt className="text-xs text-slate-600 dark:text-slate-300">{p.etiqueta}</dt>
            <dd className={`font-semibold tabular-nums ${p.destacado ? 'text-xl text-blue-900 dark:text-blue-200' : 'text-lg'}`}>
              {p.valor === null || p.valor === undefined ? '—' : formatear(p.valor, p.decimales)}
              <span className="ml-1 text-sm font-normal text-slate-600 dark:text-slate-300">{p.unidad}</span>
            </dd>
          </div>
        ))}
      </dl>

      {extra}

      {hayComprob && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-300">Comprobaciones normativas</h3>
          <ul>{resultado.comprobaciones.map((c) => <FilaComprobacion key={c.id} c={c} />)}</ul>
        </div>
      )}

      {resultado.avisos.length > 0 && (
        <ul className="flex flex-col gap-2">
          {resultado.avisos.map((a) => (
            <li key={a.mensaje} className={`rounded-lg border px-3 py-2 text-sm ${estiloAviso[a.nivel]}`}>
              <span className="mr-1" aria-hidden>{iconoAviso[a.nivel]}</span>
              {a.nivel === 'verificar' && <strong>VERIFICAR: </strong>}
              {a.mensaje}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setDesarrollo(!desarrollo)}
          aria-expanded={desarrollo}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          {desarrollo ? 'Ocultar desarrollo' : 'Ver desarrollo'}
        </button>
        <button type="button" onClick={() => void exportar('pdf')} disabled={exportando !== null}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800">
          {exportando === 'pdf' ? 'Generando…' : 'Memoria PDF'}
        </button>
        <button type="button" onClick={() => void exportar('xlsx')} disabled={exportando !== null}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800">
          {exportando === 'xlsx' ? 'Generando…' : 'Excel'}
        </button>
        {acciones}
        {registro && <GuardarCalculo datos={datos} origen={registro.origen} />}
      </div>
      {errorExport && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{errorExport}</p>}

      {desarrollo && (
        <div className="flex flex-col gap-3">
          <ol className="flex flex-col gap-2">
            {resultado.pasos.map((p, i) => (
              <li key={p.id + i} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{i + 1}. {p.titulo}</p>
                <div className="overflow-x-auto">
                  <Formula
                    bloque
                    tex={[p.simbolo, p.formula, p.sustitucion].filter(Boolean).join(' = ')
                      + ` = \\mathbf{${texMiles(p.valor)}}\\ ${unidadTex(p.unidad)}`}
                  />
                </div>
                {(p.referencia || p.nota) && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {p.referencia && <span>📖 {p.referencia}</span>}
                    {p.referencia && p.nota && ' · '}
                    {p.nota}
                  </p>
                )}
              </li>
            ))}
          </ol>
          <div>
            <h3 className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-300">Normativa y tablas utilizadas</h3>
            <ul className="list-inside list-disc text-sm text-slate-600 dark:text-slate-400">
              {resultado.normativa.map((n) => <li key={n}>{n}</li>)}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

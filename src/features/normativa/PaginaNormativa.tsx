import { useState } from 'react';
import { CATALOGO } from './catalogo';

const NORMAS = [
  ['REBT', 'Reglamento Electrotécnico para Baja Tensión, RD 842/2002, e ITC-BT'],
  ['RLAT', 'Reglamento de Líneas de Alta Tensión, RD 223/2008, ITC-LAT 06 y 07'],
  ['RAT', 'Reglamento de instalaciones de alta tensión, RD 337/2014, ITC-RAT 13'],
  ['UNE-EN 60909-0', 'Corrientes de cortocircuito en sistemas trifásicos de corriente alterna'],
  ['UNE-HD 60364-5-52', 'Intensidades admisibles en BT'],
  ['UNESA', 'Método de cálculo y proyecto de instalaciones de puesta a tierra para CT'],
  ['e-distribución', 'Proyectos tipo FYZ30000 (CT) y FYZ31000 (líneas subterráneas MT)'],
] as const;

export default function PaginaNormativa() {
  const [soloPendientes, setSoloPendientes] = useState(false);
  const pendientes = CATALOGO.filter((t) => t.estado === 'VERIFICAR' || t.entradasVerificar.length > 0);
  const lista = soloPendientes ? pendientes : CATALOGO;
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-bold sm:text-2xl">Normativa y tablas</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {CATALOGO.length} tablas cargadas · <strong className="text-fuchsia-700 dark:text-fuchsia-400">{pendientes.length} con valores VERIFICAR</strong>.
          Las tablas VERIFICAR proceden de fuentes secundarias o de memoria: contraste con la norma original antes de firmar.
        </p>
      </header>
      <section className="rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-2 font-semibold">Normas de referencia</h2>
        <dl className="grid gap-1 sm:grid-cols-[auto_1fr] sm:gap-x-4">
          {NORMAS.map(([k, v]) => <div key={k} className="contents"><dt className="font-medium">{k}</dt><dd className="mb-1 text-slate-600 sm:mb-0 dark:text-slate-400">{v}</dd></div>)}
        </dl>
      </section>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-blue-700" checked={soloPendientes} onChange={(e) => setSoloPendientes(e.target.checked)} />
        Mostrar solo las pendientes de verificar
      </label>
      <ul className="flex flex-col gap-2">
        {lista.map((t) => {
          const verificar = t.estado === 'VERIFICAR';
          return (
            <li key={t.id} className={`rounded-xl border p-3 text-sm ${verificar ? 'border-fuchsia-300 bg-fuchsia-50/60 dark:border-fuchsia-900 dark:bg-fuchsia-950/30' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold">{t.titulo}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${verificar ? 'bg-fuchsia-200 text-fuchsia-900 dark:bg-fuchsia-900 dark:text-fuchsia-100' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'}`}>
                  {verificar ? 'VERIFICAR' : 'Confirmado'}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-400">📖 {t.fuente}{t.apartado ? `, ${t.apartado}` : ''}</p>
              {t.notas && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{t.notas}</p>}
              {t.entradasVerificar.length > 0 && (
                <ul className="mt-1 list-inside list-disc text-xs text-fuchsia-800 dark:text-fuchsia-300">
                  {t.entradasVerificar.map((e) => <li key={e.clave}>VERIFICAR «{e.clave}»{e.nota ? `: ${e.nota}` : ''}</li>)}
                </ul>
              )}
              {t.revision && <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">Revisado por {t.revision.por} ({t.revision.fecha})</p>}
              <p className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">src/data/normativa/{t.archivo} · {t.id}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

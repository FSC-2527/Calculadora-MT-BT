import { Link } from 'react-router-dom';
import { MODULOS } from './modulos';

export function Inicio() {
  const grupos = [...new Set(MODULOS.map((m) => m.grupo))];
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Calculadora de ingeniería eléctrica</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Cálculos de BT y MT/AT según REBT, ITC-LAT, ITC-RAT y UNE-EN 60909, con desarrollo completo y referencia normativa.
        </p>
      </div>
      {grupos.map((g) => (
        <section key={g}>
          <h2 className="mb-2 text-sm font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">{g}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MODULOS.filter((m) => m.grupo === g).map((m) =>
              m.componente ? (
                <Link key={m.ruta} to={m.ruta}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-400 hover:shadow dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700">
                  <p className="font-semibold text-blue-900 dark:text-blue-300">{m.titulo}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{m.descripcion}</p>
                </Link>
              ) : (
                <div key={m.ruta} className="rounded-xl border border-dashed border-slate-300 p-4 text-slate-400 dark:border-slate-700 dark:text-slate-600">
                  <p className="font-semibold">{m.titulo}</p>
                  <p className="text-sm">{m.descripcion} · <em>fase {m.fase}</em></p>
                </div>
              ),
            )}
          </div>
        </section>
      ))}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Los valores marcados como <strong>VERIFICAR</strong> proceden de transcripciones pendientes de contrastar con la norma original.
        El técnico firmante es responsable de revisar los resultados.
      </p>
    </div>
  );
}

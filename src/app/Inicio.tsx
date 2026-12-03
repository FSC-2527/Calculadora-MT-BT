import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MODULOS } from './modulos';
import { usePreferencias } from '../store/preferencias';
import { Campo } from '../components/Campos';
import type { CalculoGuardado, Proyecto } from '../store/proyectos/tipos';
import { listarHistorial, obtenerProyecto } from '../store/proyectos/repositorio';

/** Normaliza para buscar sin tildes ni mayúsculas. */
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function Inicio() {
  const { autor, setAutor, proyectoActivo, setProyectoActivo } = usePreferencias();
  const [busqueda, setBusqueda] = useState('');
  const [activo, setActivo] = useState<Proyecto | null>(null);
  const [recientes, setRecientes] = useState<CalculoGuardado[]>([]);

  useEffect(() => {
    if (!proyectoActivo) { setActivo(null); return; }
    void obtenerProyecto(proyectoActivo).then((p) => { setActivo(p ?? null); if (!p) setProyectoActivo(null); }).catch(() => undefined);
  }, [proyectoActivo, setProyectoActivo]);
  useEffect(() => { void listarHistorial().then((h) => setRecientes(h.slice(0, 4))).catch(() => undefined); }, []);

  const q = norm(busqueda.trim());
  const modulos = MODULOS.filter((m) => !q || norm(`${m.titulo} ${m.descripcion} ${m.grupo}`).includes(q));
  const grupos = [...new Set(modulos.map((m) => m.grupo))];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Calculadora de ingeniería eléctrica</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Cálculos de BT y MT/AT según REBT, ITC-LAT, ITC-RAT y UNE-EN 60909, con desarrollo completo y referencia normativa.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to={activo ? `/proyectos/${activo.id}` : '/proyectos'}
          className="rounded-xl border border-blue-200 bg-blue-50 p-4 transition hover:border-blue-400 dark:border-blue-900 dark:bg-blue-950/40">
          <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase dark:text-blue-300">📁 {activo ? 'Proyecto activo' : 'Proyectos'}</p>
          <p className="font-semibold text-blue-950 dark:text-blue-100">{activo ? activo.nombre : 'Crear o abrir un proyecto'}</p>
          <p className="text-sm text-blue-800/80 dark:text-blue-200/70">{activo ? 'Los cálculos se guardan aquí por defecto.' : 'Agrupe los cálculos de una obra y genere la memoria completa.'}</p>
        </Link>
        <Link to="/historial" className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">🕘 Últimos cálculos</p>
          {recientes.length ? (
            <ul className="text-sm text-slate-700 dark:text-slate-300">
              {recientes.map((c) => <li key={c.id} className="truncate">{c.modulo} <span className="text-xs text-slate-500">· {new Date(c.fecha).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</span></li>)}
            </ul>
          ) : <p className="text-sm text-slate-500">Todavía no hay cálculos en el historial.</p>}
        </Link>
      </div>

      <div>
        <label htmlFor="buscar-modulo" className="sr-only">Buscar módulo</label>
        <input id="buscar-modulo" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="🔍 Buscar cálculo (p. ej. «tierra», «cortocircuito», «transformador»)"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900" />
      </div>

      {grupos.length === 0 && <p className="text-slate-500">Ningún módulo coincide con «{busqueda}».</p>}
      {grupos.map((g) => (
        <section key={g}>
          <h2 className="mb-2 text-sm font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">{g}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {modulos.filter((m) => m.grupo === g).map((m) =>
              m.componente ? (
                <Link key={m.ruta} to={m.ruta}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-400 hover:shadow dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700">
                  <p className="font-semibold text-blue-900 dark:text-blue-300">{m.titulo}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{m.descripcion}</p>
                </Link>
              ) : (
                <div key={m.ruta} className="rounded-xl border border-dashed border-slate-300 p-4 text-slate-400 dark:border-slate-700 dark:text-slate-600">
                  <p className="font-semibold">{m.titulo}</p>
                  <p className="text-sm">{m.descripcion} · <em>próximamente</em></p>
                </div>
              ),
            )}
          </div>
        </section>
      ))}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-2 text-base font-semibold">Preferencias</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Autor por defecto de las memorias" valor={autor} onChange={setAutor} placeholder="Técnico redactor" />
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">El nombre del proyecto de las memorias se toma del proyecto activo.</p>
      </section>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Los valores marcados como <strong>VERIFICAR</strong> proceden de transcripciones pendientes de contrastar con la norma original
        (ver <Link to="/normativa" className="underline">Normativa y tablas</Link>). El técnico firmante es responsable de revisar los resultados.
      </p>
    </div>
  );
}

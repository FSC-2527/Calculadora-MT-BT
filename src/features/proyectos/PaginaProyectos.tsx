import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Boton, Campo, Seccion } from '../../components/Campos';
import type { Proyecto } from '../../store/proyectos/tipos';
import { contarCalculos, crearProyecto, importarProyecto, listarProyectos } from '../../store/proyectos/repositorio';
import { pedirAlmacenamientoPersistente } from '../../store/proyectos/persistencia';
import { usePreferencias } from '../../store/preferencias';
import { fechaCorta } from './comun';

export default function PaginaProyectos() {
  const [proyectos, setProyectos] = useState<(Proyecto & { n: number })[] | null>(null);
  const [nuevo, setNuevo] = useState({ nombre: '', cliente: '', ubicacion: '', autor: '' });
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { proyectoActivo, setProyectoActivo, autor } = usePreferencias();
  const navegar = useNavigate();
  const archivo = useRef<HTMLInputElement>(null);

  const cargar = useCallback(async () => {
    const ps = await listarProyectos();
    setProyectos(await Promise.all(ps.map(async (p) => ({ ...p, n: await contarCalculos(p.id) }))));
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const crear = async () => {
    setError(null);
    try {
      const p = await crearProyecto({ ...nuevo, autor: nuevo.autor || autor });
      void pedirAlmacenamientoPersistente();
      setProyectoActivo(p.id);
      navegar(`/proyectos/${p.id}`);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };

  const importar = async (f: File) => {
    setError(null);
    try {
      const p = await importarProyecto(JSON.parse(await f.text()) as unknown);
      navegar(`/proyectos/${p.id}`);
    } catch (e) {
      setError(e instanceof SyntaxError ? 'El archivo no es un JSON válido.' : e instanceof Error ? e.message : String(e));
    }
  };

  const set = (k: keyof typeof nuevo) => (v: string) => setNuevo((s) => ({ ...s, [k]: v }));
  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Proyectos</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Se guardan en este dispositivo. Exporte una copia de seguridad (JSON) para llevarlos a otro equipo.</p>
        </div>
        <div className="flex gap-2">
          <Boton variante="secundario" onClick={() => archivo.current?.click()}>Importar copia…</Boton>
          <Boton onClick={() => setCreando(!creando)}>Nuevo proyecto</Boton>
        </div>
        <input ref={archivo} type="file" accept="application/json,.json" className="hidden" aria-label="Archivo de copia de seguridad"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void importar(f); e.target.value = ''; }} />
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
      {creando && (
        <Seccion titulo="Nuevo proyecto">
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Nombre del proyecto" valor={nuevo.nombre} onChange={set('nombre')} placeholder="p. ej. CT 630 kVA Polígono Norte" />
            <Campo etiqueta="Cliente" valor={nuevo.cliente} onChange={set('cliente')} />
            <Campo etiqueta="Emplazamiento" valor={nuevo.ubicacion} onChange={set('ubicacion')} />
            <Campo etiqueta="Autor" valor={nuevo.autor} onChange={set('autor')} placeholder={autor || 'Técnico redactor'} />
            <div className="sm:col-span-2"><Boton onClick={() => void crear()}>Crear proyecto</Boton></div>
          </div>
        </Seccion>
      )}
      {proyectos === null ? <p className="text-slate-500 dark:text-slate-400">Cargando…</p> : proyectos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:text-slate-400 dark:border-slate-700">
          <p>Aún no hay proyectos.</p>
          <p className="text-sm">Cree uno, o haga un cálculo y pulse «Guardar en proyecto».</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {proyectos.map((p) => (
            <li key={p.id}>
              <Link to={`/proyectos/${p.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-blue-900 dark:text-blue-300">{p.nombre}</p>
                  {p.id === proyectoActivo && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900/60 dark:text-blue-200">Activo</span>}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">{[p.cliente, p.ubicacion].filter(Boolean).join(' · ') || '—'}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{p.n} cálculo{p.n === 1 ? '' : 's'} · modificado {fechaCorta(p.modificado)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

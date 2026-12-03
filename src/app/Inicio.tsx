import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MODULOS } from './modulos';
import { usePreferencias } from '../store/preferencias';
import { Campo } from '../components/Campos';
import type { CalculoGuardado, Proyecto } from '../store/proyectos/tipos';
import { listarHistorial, obtenerProyecto } from '../store/proyectos/repositorio';

/** Reduce una imagen a ≤ 400 px de ancho y la devuelve como data URL PNG (cabe en las preferencias). */
async function reducirImagen(f: File): Promise<string> {
  const url = URL.createObjectURL(f);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 400 / img.width, 160 / img.height);
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Normaliza para buscar sin tildes ni mayúsculas. */
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function Inicio() {
  const { autor, setAutor, proyectoActivo, setProyectoActivo, firma, setFirma } = usePreferencias();
  const [errorLogo, setErrorLogo] = useState<string | null>(null);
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
              {recientes.map((c) => <li key={c.id} className="truncate">{c.modulo} <span className="text-xs text-slate-500 dark:text-slate-400">· {new Date(c.fecha).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</span></li>)}
            </ul>
          ) : <p className="text-sm text-slate-500 dark:text-slate-400">Todavía no hay cálculos en el historial.</p>}
        </Link>
      </div>

      <div>
        <label htmlFor="buscar-modulo" className="sr-only">Buscar módulo</label>
        <input id="buscar-modulo" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="🔍 Buscar cálculo (p. ej. «tierra», «cortocircuito», «transformador»)"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900" />
      </div>

      {grupos.length === 0 && <p className="text-slate-500 dark:text-slate-400">Ningún módulo coincide con «{busqueda}».</p>}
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
                <div key={m.ruta} className="rounded-xl border border-dashed border-slate-300 p-4 text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <p className="font-semibold">{m.titulo}</p>
                  <p className="text-sm">{m.descripcion} · <em>próximamente</em></p>
                </div>
              ),
            )}
          </div>
        </section>
      ))}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-2 text-base font-semibold">Firma y cabecera de las memorias</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Técnico (autor por defecto)" valor={autor} onChange={setAutor} placeholder="Nombre y apellidos" />
          <Campo etiqueta="Titulación" valor={firma.titulacion} onChange={(titulacion) => setFirma({ titulacion })} placeholder="p. ej. Ingeniero Técnico Industrial" />
          <Campo etiqueta="Nº de colegiado" valor={firma.colegiado} onChange={(colegiado) => setFirma({ colegiado })} placeholder="p. ej. 1234 (COGITI Sevilla)" />
          <Campo etiqueta="Empresa" valor={firma.empresa} onChange={(empresa) => setFirma({ empresa })} placeholder="Aparece en la cabecera de cada página" />
          <div className="flex flex-col gap-1 text-sm sm:col-span-2">
            <span className="font-medium text-slate-700 dark:text-slate-300">Logotipo (cabecera de las memorias)</span>
            <div className="flex flex-wrap items-center gap-3">
              {firma.logo && <img src={firma.logo} alt="Logotipo actual" className="h-10 max-w-40 rounded border border-slate-200 bg-white object-contain p-1 dark:border-slate-700" />}
              <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                {firma.logo ? 'Cambiar logotipo…' : 'Subir logotipo…'}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  setErrorLogo(null);
                  void reducirImagen(f).then((logo) => setFirma({ logo })).catch(() => setErrorLogo('No se ha podido leer la imagen.'));
                }} />
              </label>
              {firma.logo && <button type="button" className="text-sm text-red-700 underline dark:text-red-400" onClick={() => setFirma({ logo: '' })}>Quitar</button>}
            </div>
            {errorLogo && <p role="alert" className="text-red-700 dark:text-red-400">{errorLogo}</p>}
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Al final de cada memoria se añade el bloque «Fdo.:» con estos datos. El nombre del proyecto se toma del proyecto activo, y su autor, si lo tiene, prevalece sobre el técnico por defecto.
        </p>
      </section>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Los valores marcados como <strong>VERIFICAR</strong> proceden de transcripciones pendientes de contrastar con la norma original
        (ver <Link to="/normativa" className="underline">Normativa y tablas</Link>). El técnico firmante es responsable de revisar los resultados.
      </p>
    </div>
  );
}

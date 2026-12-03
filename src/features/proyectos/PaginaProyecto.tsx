import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Boton, Campo, Seccion } from '../../components/Campos';
import type { CalculoGuardado, Proyecto } from '../../store/proyectos/tipos';
import {
  actualizarCalculo, actualizarProyecto, duplicarCalculo, eliminarCalculo, eliminarProyecto, exportarProyecto, listarCalculos, obtenerProyecto,
} from '../../store/proyectos/repositorio';
import { limpiarFirma, usePreferencias } from '../../store/preferencias';
import { nombreArchivo } from '../../export/informe';
import { aInforme, claseBotonPeq, descargarJson, TarjetaCalculo } from './comun';
import { MODULOS } from '../../app/modulos';

export default function PaginaProyecto() {
  const { id = '' } = useParams();
  const navegar = useNavigate();
  const [proyecto, setProyecto] = useState<Proyecto | null | undefined>(undefined);
  const [calculos, setCalculos] = useState<CalculoGuardado[]>([]);
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({ nombre: '', cliente: '', ubicacion: '', autor: '', descripcion: '' });
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { proyectoActivo, setProyectoActivo, firma, autor } = usePreferencias();

  const cargar = useCallback(async () => {
    const p = await obtenerProyecto(id);
    setProyecto(p ?? null);
    if (p) {
      setCalculos(await listarCalculos(id));
      setForm({ nombre: p.nombre, cliente: p.cliente ?? '', ubicacion: p.ubicacion ?? '', autor: p.autor ?? '', descripcion: p.descripcion ?? '' });
    }
  }, [id]);
  useEffect(() => { void cargar(); }, [cargar]);

  const tarea = async (nombre: string, f: () => Promise<void>) => {
    setOcupado(nombre); setError(null);
    try { await f(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setOcupado(null); }
  };

  if (proyecto === undefined) return <p className="text-slate-500 dark:text-slate-400">Cargando…</p>;
  if (proyecto === null) return <div className="flex flex-col gap-2"><p>El proyecto no existe o se ha eliminado.</p><Link className="text-blue-700 underline" to="/proyectos">Volver a proyectos</Link></div>;

  const datosInforme = () => ({ nombre: proyecto.nombre, fecha: new Date(), firma: limpiarFirma(firma),
    ...(proyecto.autor || autor ? { autor: proyecto.autor || autor } : {}),
    ...(proyecto.cliente ? { cliente: proyecto.cliente } : {}), ...(proyecto.ubicacion ? { ubicacion: proyecto.ubicacion } : {}),
    ...(proyecto.descripcion ? { descripcion: proyecto.descripcion } : {}) });
  const informes = () => calculos.map((c) => ({ ...aInforme(c, proyecto), firma: limpiarFirma(firma) }));
  const incumplen = calculos.filter((c) => c.cumple === false).length;
  const set = (k: keyof typeof form) => (v: string) => setForm((s) => ({ ...s, [k]: v }));

  return (
    <div className="flex flex-col gap-4">
      <header>
        <Link to="/proyectos" className="text-sm text-blue-700 hover:underline dark:text-blue-300">← Proyectos</Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold sm:text-2xl">{proyecto.nombre}</h1>
          {proyecto.id === proyectoActivo
            ? <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900/60 dark:text-blue-200">Proyecto activo</span>
            : <button type="button" className={claseBotonPeq} onClick={() => setProyectoActivo(proyecto.id)}>Marcar como activo</button>}
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {[proyecto.cliente, proyecto.ubicacion, proyecto.autor].filter(Boolean).join(' · ') || 'Sin datos de cliente'}
          {' · '}{calculos.length} cálculo{calculos.length === 1 ? '' : 's'}
          {incumplen > 0 && <strong className="text-red-700 dark:text-red-400"> · {incumplen} NO CUMPLE{incumplen > 1 ? 'N' : ''}</strong>}
        </p>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <Boton onClick={() => void tarea('pdf', async () => (await import('../../export/pdf')).descargarPdfProyecto(datosInforme(), informes()))}>
          {ocupado === 'pdf' ? 'Generando…' : 'Memoria PDF completa'}
        </Boton>
        <Boton variante="secundario" onClick={() => void tarea('xlsx', async () => (await import('../../export/excel')).descargarExcelProyecto(datosInforme(), informes()))}>
          {ocupado === 'xlsx' ? 'Generando…' : 'Excel completo'}
        </Boton>
        <Boton variante="secundario" onClick={() => void tarea('json', async () => descargarJson(await exportarProyecto(id), nombreArchivo({ titulo: proyecto.nombre, fecha: new Date() }, 'json')))}>
          Copia de seguridad (JSON)
        </Boton>
        <Boton variante="secundario" onClick={() => setEditando(!editando)}>Editar datos</Boton>
      </div>

      {editando && (
        <Seccion titulo="Datos del proyecto">
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Nombre del proyecto" valor={form.nombre} onChange={set('nombre')} />
            <Campo etiqueta="Cliente" valor={form.cliente} onChange={set('cliente')} />
            <Campo etiqueta="Emplazamiento" valor={form.ubicacion} onChange={set('ubicacion')} />
            <Campo etiqueta="Autor" valor={form.autor} onChange={set('autor')} />
            <div className="sm:col-span-2"><Campo etiqueta="Descripción (portada de la memoria)" valor={form.descripcion} onChange={set('descripcion')} /></div>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Boton onClick={() => void tarea('guardar', async () => { setProyecto(await actualizarProyecto(id, form)); setEditando(false); })}>Guardar</Boton>
              <Boton variante="peligro" onClick={() => {
                if (!confirm(`¿Eliminar el proyecto «${proyecto.nombre}» y sus ${calculos.length} cálculos? No se puede deshacer.`)) return;
                void tarea('eliminar', async () => {
                  await eliminarProyecto(id);
                  if (proyectoActivo === id) setProyectoActivo(null);
                  navegar('/proyectos');
                });
              }}>Eliminar proyecto</Boton>
            </div>
          </div>
        </Seccion>
      )}

      {calculos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500 dark:text-slate-400 dark:border-slate-700">
          <p className="mb-2">Este proyecto aún no tiene cálculos. Abra un módulo, calcule y pulse <strong>«Guardar en proyecto»</strong>.</p>
          <div className="flex flex-wrap gap-2">
            {MODULOS.filter((m) => m.componente).slice(0, 6).map((m) => <Link key={m.ruta} to={m.ruta} onClick={() => setProyectoActivo(id)} className={claseBotonPeq}>{m.titulo}</Link>)}
          </div>
        </div>
      ) : (
        <ol className="flex flex-col gap-2">
          {calculos.map((c, i) => (
            <TarjetaCalculo key={c.id} c={c} numero={i + 1} enlace={`${c.ruta}?calculo=${c.id}`} acciones={<>
              <button type="button" className={claseBotonPeq} onClick={() => {
                const n = prompt('Nuevo nombre del cálculo', c.nombre);
                if (n?.trim()) void tarea('renombrar', async () => { await actualizarCalculo(c.id, { nombre: n.trim() }); await cargar(); });
              }}>Renombrar</button>
              <button type="button" className={claseBotonPeq} onClick={() => void tarea('duplicar', async () => { await duplicarCalculo(c.id); await cargar(); })}>Duplicar</button>
              <button type="button" className={claseBotonPeq} onClick={() => void tarea('pdf1', async () => (await import('../../export/pdf')).descargarPdf({ ...aInforme(c, { ...proyecto, ...(proyecto.autor || autor ? { autor: proyecto.autor || autor } : {}) }), firma: limpiarFirma(firma) }))}>PDF</button>
              <button type="button" className={`${claseBotonPeq} text-red-700 dark:text-red-400`} onClick={() => {
                if (confirm(`¿Eliminar «${c.nombre}»?`)) void tarea('borrar', async () => { await eliminarCalculo(c.id); await cargar(); });
              }}>Eliminar</button>
            </>} />
          ))}
        </ol>
      )}
    </div>
  );
}

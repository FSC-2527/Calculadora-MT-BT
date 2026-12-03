import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CalculoGuardado, Proyecto } from '../store/proyectos/tipos';
import { actualizarCalculo, crearProyecto, guardarCalculo, listarProyectos, type DatosCalculo } from '../store/proyectos/repositorio';
import { usePreferencias } from '../store/preferencias';
import { pedirAlmacenamientoPersistente } from '../store/proyectos/persistencia';

const NUEVO = '__nuevo__';
const claseBoton = 'rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800';
const claseCampo = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base dark:border-slate-700 dark:bg-slate-950';

/** Botones y formulario para guardar el cálculo actual en un proyecto. */
export function GuardarCalculo({ datos, origen }: { datos: () => DatosCalculo; origen: CalculoGuardado | null }) {
  const { proyectoActivo, setProyectoActivo } = usePreferencias();
  const [abierto, setAbierto] = useState(false);
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [destino, setDestino] = useState<string>('');
  const [nombreProyecto, setNombreProyecto] = useState('');
  const [nombre, setNombre] = useState('');
  const [guardado, setGuardado] = useState<{ id: string; nombre: string; proyecto: Proyecto | { id: string; nombre: string } } | null>(
    origen?.proyectoId ? { id: origen.id, nombre: origen.nombre, proyecto: { id: origen.proyectoId, nombre: '' } } : null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    void listarProyectos().then((ps) => {
      setProyectos(ps);
      setDestino((d) => d || (ps.some((p) => p.id === proyectoActivo) ? proyectoActivo! : ps[0]?.id ?? NUEVO));
    });
    setNombre((n) => n || datos().modulo);
  }, [abierto, proyectoActivo, datos]);

  const ejecutar = async (f: () => Promise<void>) => {
    setOcupado(true); setError(null); setMensaje(null);
    try { await f(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setOcupado(false); }
  };

  const guardarNuevo = () => ejecutar(async () => {
    if (!nombre.trim()) throw new Error('Indique un nombre para el cálculo.');
    let p = proyectos.find((x) => x.id === destino);
    if (destino === NUEVO) {
      p = await crearProyecto({ nombre: nombreProyecto });
      void pedirAlmacenamientoPersistente();
    }
    if (!p) throw new Error('Seleccione un proyecto.');
    const c = await guardarCalculo(p.id, { ...datos(), nombre: nombre.trim() });
    setProyectoActivo(p.id);
    setGuardado({ id: c.id, nombre: c.nombre, proyecto: p });
    setMensaje(`Guardado en «${p.nombre}».`);
    setAbierto(false);
  });

  const actualizar = () => ejecutar(async () => {
    if (!guardado) return;
    await actualizarCalculo(guardado.id, { ...datos(), nombre: guardado.nombre });
    setMensaje(`«${guardado.nombre}» actualizado.`);
  });

  return (
    <div className="flex basis-full flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {guardado && <button type="button" className={claseBoton} disabled={ocupado} onClick={() => void actualizar()}>💾 Actualizar «{guardado.nombre}»</button>}
        <button type="button" className={claseBoton} aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
          {guardado ? 'Guardar como nuevo…' : '💾 Guardar en proyecto…'}
        </button>
      </div>
      {abierto && (
        <div className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-2 dark:border-slate-700">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Proyecto</span>
            <select className={claseCampo} value={destino} onChange={(e) => setDestino(e.target.value)}>
              {proyectos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              <option value={NUEVO}>➕ Nuevo proyecto…</option>
            </select>
          </label>
          {destino === NUEVO && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Nombre del nuevo proyecto</span>
              <input className={claseCampo} value={nombreProyecto} onChange={(e) => setNombreProyecto(e.target.value)} placeholder="Obra, instalación…" />
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            <span className="font-medium">Nombre del cálculo</span>
            <input className={claseCampo} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="p. ej. Derivación individual planta 2" />
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button type="button" disabled={ocupado} onClick={() => void guardarNuevo()}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">Guardar</button>
            <button type="button" className={claseBoton} onClick={() => setAbierto(false)}>Cancelar</button>
          </div>
        </div>
      )}
      {mensaje && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
          ✓ {mensaje} {guardado && <Link className="underline" to={`/proyectos/${guardado.proyecto.id}`}>Ver proyecto</Link>}
        </p>
      )}
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}

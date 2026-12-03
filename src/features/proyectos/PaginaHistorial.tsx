import { useCallback, useEffect, useState } from 'react';
import { Boton } from '../../components/Campos';
import type { CalculoGuardado } from '../../store/proyectos/tipos';
import { eliminarHistorial, listarHistorial, MAX_HISTORIAL, vaciarHistorial } from '../../store/proyectos/repositorio';
import { claseBotonPeq, TarjetaCalculo } from './comun';

export default function PaginaHistorial() {
  const [items, setItems] = useState<CalculoGuardado[] | null>(null);
  const [filtro, setFiltro] = useState('');
  const cargar = useCallback(async () => setItems(await listarHistorial()), []);
  useEffect(() => { void cargar(); }, [cargar]);
  const visibles = items?.filter((c) => !filtro || c.modulo.toLowerCase().includes(filtro.toLowerCase()));
  const modulos = [...new Set(items?.map((c) => c.modulo))];
  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Historial</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Últimos {MAX_HISTORIAL} cálculos realizados en este dispositivo. Ábralos para revisarlos o guardarlos en un proyecto.</p>
        </div>
        {!!items?.length && <Boton variante="peligro" onClick={() => { if (confirm('¿Vaciar todo el historial?')) void vaciarHistorial().then(cargar); }}>Vaciar historial</Boton>}
      </header>
      {modulos.length > 1 && (
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar por módulo">
          <button type="button" className={`${claseBotonPeq} ${!filtro ? 'bg-blue-100 dark:bg-blue-950' : ''}`} onClick={() => setFiltro('')}>Todos</button>
          {modulos.map((m) => <button key={m} type="button" className={`${claseBotonPeq} ${filtro === m ? 'bg-blue-100 dark:bg-blue-950' : ''}`} onClick={() => setFiltro(m)}>{m}</button>)}
        </div>
      )}
      {visibles === undefined ? <p className="text-slate-500 dark:text-slate-400">Cargando…</p> : visibles.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:text-slate-400 dark:border-slate-700">El historial está vacío.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visibles.map((c) => (
            <TarjetaCalculo key={c.id} c={c} enlace={`${c.ruta}?historial=${c.id}`} acciones={
              <button type="button" className={claseBotonPeq} onClick={() => void eliminarHistorial(c.id).then(cargar)}>Quitar</button>
            } />
          ))}
        </ul>
      )}
    </div>
  );
}

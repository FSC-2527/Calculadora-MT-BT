import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ContextoRegistro, type RegistroCalculo } from './registro';
import type { CalculoGuardado, Proyecto } from '../../store/proyectos/tipos';
import { obtenerCalculo, obtenerHistorial, obtenerProyecto } from '../../store/proyectos/repositorio';

/**
 * Envuelve la página de un módulo: crea el registro del formulario y, si la
 * URL lleva `?calculo=<id>` (proyecto) o `?historial=<id>`, carga el cálculo
 * guardado y lo restaura antes de montar la página.
 */
export function ContenedorCalculo({ ruta, modulo, Pagina }: { ruta: string; modulo: string; Pagina: ComponentType }) {
  const [params] = useSearchParams();
  const idCalculo = params.get('calculo');
  const idHistorial = params.get('historial');
  const clave = idCalculo ?? idHistorial ?? 'nuevo';
  const [estado, setEstado] = useState<{ clave: string; origen: CalculoGuardado | null; proyecto?: Proyecto; error?: string } | null>(
    clave === 'nuevo' ? { clave, origen: null } : null);

  useEffect(() => {
    if (clave === 'nuevo') { setEstado({ clave, origen: null }); return; }
    let vigente = true;
    setEstado(null);
    (async () => {
      const c = idCalculo ? await obtenerCalculo(idCalculo) : await obtenerHistorial(idHistorial!);
      const p = c?.proyectoId ? await obtenerProyecto(c.proyectoId) : undefined;
      if (!vigente) return;
      if (!c || c.ruta !== ruta) setEstado({ clave, origen: null, error: 'No se ha encontrado el cálculo guardado.' });
      else setEstado({ clave, origen: c, ...(p ? { proyecto: p } : {}) });
    })().catch((e: unknown) => vigente && setEstado({ clave, origen: null, error: String(e) }));
    return () => { vigente = false; };
  }, [clave, idCalculo, idHistorial, ruta]);

  const registro = useMemo<RegistroCalculo | null>(() => estado && estado.clave === clave ? {
    ruta, modulo, valores: {}, inicial: estado.origen?.formulario ?? null, origen: estado.origen, historial: !estado.origen,
  } : null, [estado, clave, ruta, modulo]);

  if (!registro || !estado) return <p className="p-4 text-slate-500 dark:text-slate-400">Cargando cálculo…</p>;
  return (
    <ContextoRegistro.Provider value={registro}>
      {estado.error && <p role="alert" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{estado.error}</p>}
      {estado.origen && (
        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          <span aria-hidden>📂</span>
          {estado.proyecto
            ? <span>Cálculo <strong>«{estado.origen.nombre}»</strong> del proyecto <Link className="font-semibold underline" to={`/proyectos/${estado.proyecto.id}`}>{estado.proyecto.nombre}</Link></span>
            : <span>Cálculo del historial ({new Date(estado.origen.fecha).toLocaleString('es-ES')})</span>}
          <span className="text-xs text-blue-700 dark:text-blue-300">· Modifique los datos y vuelva a calcular para actualizarlo.</span>
        </div>
      )}
      <Pagina key={clave} />
    </ContextoRegistro.Provider>
  );
}

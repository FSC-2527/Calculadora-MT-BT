import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface EventoInstalacion extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Aviso de versión nueva, de disponibilidad sin conexión y botón de instalar. */
export function AvisosPWA() {
  const { needRefresh: [nueva, setNueva], offlineReady: [lista, setLista], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Comprueba si hay versión nueva cada hora mientras la app está abierta.
      if (reg) setInterval(() => { void reg.update().catch(() => undefined); }, 60 * 60 * 1000);
    },
  });
  useEffect(() => {
    if (!lista) return;
    const t = setTimeout(() => setLista(false), 6000);
    return () => clearTimeout(t);
  }, [lista, setLista]);

  if (!nueva && !lista) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-lg pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-slate-700 dark:bg-slate-900">
      <span className="flex-1">{nueva ? 'Hay una versión nueva de la calculadora.' : '✓ La aplicación ya funciona sin conexión.'}</span>
      {nueva && <button type="button" onClick={() => void updateServiceWorker(true)} className="rounded-lg bg-blue-700 px-3 py-1.5 font-semibold text-white hover:bg-blue-800">Actualizar</button>}
      <button type="button" aria-label="Cerrar aviso" onClick={() => { setNueva(false); setLista(false); }} className="rounded-lg px-2 py-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
    </div>
  );
}

/** Botón «Instalar» (Chrome/Edge/Android). En iOS se instala con Compartir → Añadir a pantalla de inicio. */
export function BotonInstalar() {
  const [evento, setEvento] = useState<EventoInstalacion | null>(null);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setEvento(e as EventoInstalacion); };
    const instalada = () => setEvento(null);
    window.addEventListener('beforeinstallprompt', h);
    window.addEventListener('appinstalled', instalada);
    return () => { window.removeEventListener('beforeinstallprompt', h); window.removeEventListener('appinstalled', instalada); };
  }, []);
  if (!evento) return null;
  return (
    <button type="button" onClick={() => { void evento.prompt(); void evento.userChoice.then(() => setEvento(null)); }}
      className="rounded-lg border border-white/30 px-2.5 py-1 text-sm hover:bg-white/10" title="Instalar la aplicación en este dispositivo">
      Instalar
    </button>
  );
}

/** Indicador de que no hay conexión (los cálculos siguen funcionando). */
export function IndicadorConexion() {
  const [enLinea, setEnLinea] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setEnLinea(true), off = () => setEnLinea(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  if (enLinea) return null;
  return <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950" title="Sin conexión: los cálculos y proyectos funcionan igualmente">Sin conexión</span>;
}

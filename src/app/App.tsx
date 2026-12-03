import { Suspense, useEffect, useState } from 'react';
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { MODULOS } from './modulos';
import { usePreferencias, type Tema } from '../store/preferencias';
import { Inicio } from './Inicio';

function aplicarTema(tema: Tema) {
  const oscuro = tema === 'oscuro' || (tema === 'sistema' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', oscuro);
}

function SelectorTema() {
  const { tema, setTema } = usePreferencias();
  useEffect(() => {
    aplicarTema(tema);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const h = () => aplicarTema(tema);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, [tema]);
  const siguiente: Record<Tema, Tema> = { sistema: 'claro', claro: 'oscuro', oscuro: 'sistema' };
  const icono: Record<Tema, string> = { sistema: '🖥️', claro: '☀️', oscuro: '🌙' };
  return (
    <button type="button" onClick={() => setTema(siguiente[tema])} title={`Tema: ${tema}`} aria-label={`Cambiar tema (actual: ${tema})`}
      className="rounded-lg p-2 text-lg hover:bg-white/10">
      {icono[tema]}
    </button>
  );
}

function Navegacion({ onNavegar }: { onNavegar?: () => void }) {
  const grupos = [...new Set(MODULOS.map((m) => m.grupo))];
  return (
    <nav className="flex flex-col gap-4 p-3 text-sm">
      {grupos.map((g) => (
        <div key={g}>
          <p className="mb-1 px-2 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">{g}</p>
          <ul>
            {MODULOS.filter((m) => m.grupo === g).map((m) => (
              <li key={m.ruta}>
                {m.componente ? (
                  <NavLink to={m.ruta} onClick={onNavegar}
                    className={({ isActive }) => `block rounded-lg px-2 py-1.5 ${isActive
                      ? 'bg-blue-100 font-semibold text-blue-900 dark:bg-blue-950 dark:text-blue-200'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                    {m.titulo}
                  </NavLink>
                ) : (
                  <span className="block cursor-not-allowed px-2 py-1.5 text-slate-400 dark:text-slate-600" title={`Disponible en la fase ${m.fase}`}>
                    {m.titulo} <span className="text-xs">· fase {m.fase}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Estructura() {
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  const actual = MODULOS.find((m) => m.ruta === loc.pathname);
  useEffect(() => { document.title = actual ? `${actual.titulo} · Calculadora Eléctrica` : 'Calculadora Eléctrica BT/MT'; }, [actual]);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-blue-900 px-3 py-2 text-white shadow pt-[max(0.5rem,env(safe-area-inset-top))] dark:bg-slate-900 dark:border-b dark:border-slate-800">
        <button type="button" className="rounded-lg p-2 hover:bg-white/10 lg:hidden" aria-label="Abrir menú" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <img src="icon.svg" alt="" className="size-7" />
          <span className="hidden sm:inline">Calculadora Eléctrica</span>
          <span className="sm:hidden">CalcEléctrica</span>
        </Link>
        <span className="ml-1 truncate text-sm text-blue-200 dark:text-slate-400">{actual ? `· ${actual.titulo}` : ''}</span>
        <div className="ml-auto"><SelectorTema /></div>
      </header>
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
          <div className="sticky top-14"><Navegacion /></div>
        </aside>
        {menu && (
          <div className="fixed inset-0 z-30 lg:hidden" onClick={() => setMenu(false)}>
            <div className="absolute inset-0 bg-black/40" />
            <aside className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-white shadow-xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
              <Navegacion onNavegar={() => setMenu(false)} />
            </aside>
          </div>
        )}
        <main className="mx-auto w-full max-w-4xl flex-1 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
          <Suspense fallback={<p className="p-4 text-slate-500">Cargando…</p>}>
            <Routes>
              <Route path="/" element={<Inicio />} />
              {MODULOS.filter((m) => m.componente).map((m) => {
                const C = m.componente!;
                return <Route key={m.ruta} path={m.ruta} element={<C />} />;
              })}
              <Route path="*" element={<Inicio />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export function App() {
  return (
    <HashRouter>
      <Estructura />
    </HashRouter>
  );
}

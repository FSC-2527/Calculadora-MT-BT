import { createContext, useContext, type ReactNode } from 'react';

/** Título y normativa de la página activa (los usa la exportación de memorias). */
export const ContextoPagina = createContext<{ titulo: string; normativa: string }>({ titulo: 'Cálculo', normativa: '' });
export const usePagina = () => useContext(ContextoPagina);

export function Pagina({ titulo, normativa, children }: { titulo: string; normativa: string; children: ReactNode }) {
  return (
    <ContextoPagina.Provider value={{ titulo, normativa }}>
      <div className="flex flex-col gap-4">
        <header>
          <h1 className="text-xl font-bold sm:text-2xl">{titulo}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{normativa}</p>
        </header>
        {children}
      </div>
    </ContextoPagina.Provider>
  );
}

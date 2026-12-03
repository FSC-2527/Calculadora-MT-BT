import type { ReactNode } from 'react';

export function Pagina({ titulo, normativa, children }: { titulo: string; normativa: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-bold sm:text-2xl">{titulo}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{normativa}</p>
      </header>
      {children}
    </div>
  );
}

import { useId, type ReactNode } from 'react';

const base =
  'w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900 shadow-sm outline-none transition '
  + 'focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 dark:bg-slate-900 dark:text-slate-100 ';
const borde = (error?: string) => (error ? 'border-red-500 dark:border-red-500' : 'border-slate-300 dark:border-slate-700');

interface CampoNumeroProps {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  /** Unidad fija o lista de unidades seleccionables. */
  unidad?: string;
  unidades?: readonly string[];
  unidadSel?: string;
  onUnidad?: (u: string) => void;
  error?: string;
  ayuda?: ReactNode;
  placeholder?: string;
}

/** Campo numérico con unidad visible. Acepta coma decimal. */
export function CampoNumero(p: CampoNumeroProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-700 dark:text-slate-300">{p.etiqueta}</label>
      <div className="flex">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          className={`${base} ${borde(p.error)} ${p.unidad || p.unidades ? 'rounded-r-none' : ''}`}
          value={p.valor}
          placeholder={p.placeholder}
          onChange={(e) => p.onChange(e.target.value)}
          aria-invalid={!!p.error}
          aria-describedby={p.error ? id + '-e' : undefined}
        />
        {p.unidades && p.onUnidad ? (
          <select
            aria-label={`Unidad de ${p.etiqueta}`}
            className="rounded-r-lg border border-l-0 border-slate-300 bg-slate-100 px-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            value={p.unidadSel}
            onChange={(e) => p.onUnidad!(e.target.value)}
          >
            {p.unidades.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        ) : p.unidad ? (
          <span className="flex min-w-12 items-center justify-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-100 px-2 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {p.unidad}
          </span>
        ) : null}
      </div>
      {p.error ? <p id={id + '-e'} className="text-sm text-red-600 dark:text-red-400">{p.error}</p>
        : p.ayuda ? <p className="text-xs text-slate-500 dark:text-slate-400">{p.ayuda}</p> : null}
    </div>
  );
}

interface SelectorProps<T extends string> {
  etiqueta: string;
  valor: T;
  onChange: (v: T) => void;
  opciones: readonly { valor: T; texto: string }[];
  error?: string;
  ayuda?: ReactNode;
}

export function Selector<T extends string>(p: SelectorProps<T>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-700 dark:text-slate-300">{p.etiqueta}</label>
      <select id={id} className={`${base} ${borde(p.error)}`} value={p.valor} onChange={(e) => p.onChange(e.target.value as T)}>
        {p.opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
      </select>
      {p.error ? <p className="text-sm text-red-600 dark:text-red-400">{p.error}</p>
        : p.ayuda ? <p className="text-xs text-slate-500 dark:text-slate-400">{p.ayuda}</p> : null}
    </div>
  );
}

export function Casilla({ etiqueta, valor, onChange }: { etiqueta: string; valor: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 py-2 text-sm text-slate-700 dark:text-slate-300">
      <input type="checkbox" className="size-4 accent-blue-700" checked={valor} onChange={(e) => onChange(e.target.checked)} />
      {etiqueta}
    </label>
  );
}

/** Interruptor de dos o más opciones en línea (segmentado). */
export function Segmentado<T extends string>({ valor, onChange, opciones, etiqueta }: {
  valor: T; onChange: (v: T) => void; opciones: readonly { valor: T; texto: string }[]; etiqueta?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      {etiqueta && <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{etiqueta}</span>}
      <div role="radiogroup" className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
        {opciones.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={valor === o.valor}
            onClick={() => onChange(o.valor)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${valor === o.valor
              ? 'bg-white text-blue-800 shadow dark:bg-slate-950 dark:text-blue-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}`}
          >
            {o.texto}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Seccion({ titulo, children, acciones }: { titulo: string; children: ReactNode; acciones?: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">{titulo}</h2>
        {acciones}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function Boton({ children, onClick, variante = 'primario', tipo = 'button' }: {
  children: ReactNode; onClick?: () => void; variante?: 'primario' | 'secundario' | 'peligro'; tipo?: 'button' | 'submit';
}) {
  const v = {
    primario: 'bg-blue-800 text-white hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500',
    secundario: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
    peligro: 'text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950',
  }[variante];
  return (
    <button type={tipo} onClick={onClick} className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${v}`}>
      {children}
    </button>
  );
}

/** Campo de texto libre. */
export function Campo({ etiqueta, valor, onChange, placeholder }: { etiqueta: string; valor: string; onChange: (v: string) => void; placeholder?: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-700 dark:text-slate-300">{etiqueta}</label>
      <input id={id} type="text" className={`${base} ${borde(undefined)}`} value={valor} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

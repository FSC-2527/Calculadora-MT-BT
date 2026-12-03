import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * Captura errores de renderizado y de carga diferida de módulos (p. ej. tras
 * desplegar una versión nueva con la página antigua abierta).
 */
export class ErrorRuta extends Component<{ children: ReactNode; clave: string }, { error: Error | null; clave: string }> {
  override state = { error: null as Error | null, clave: this.props.clave };
  static getDerivedStateFromError(error: Error) { return { error }; }
  /** Al cambiar de ruta se olvida el error anterior. */
  static getDerivedStateFromProps(props: { clave: string }, state: { error: Error | null; clave: string }) {
    return props.clave !== state.clave ? { error: null, clave: props.clave } : null;
  }
  override componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info.componentStack); }
  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const carga = /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(error.message);
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
        <p className="font-semibold">{carga ? 'No se ha podido cargar esta página.' : 'Se ha producido un error inesperado.'}</p>
        <p className="text-sm">{carga
          ? 'Puede que haya una versión nueva de la aplicación o que no haya conexión y la página no esté aún en caché.'
          : error.message}</p>
        <div><button type="button" onClick={() => location.reload()} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800">Recargar</button></div>
      </div>
    );
  }
}

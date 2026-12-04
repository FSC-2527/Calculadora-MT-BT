/**
 * Sustituto de `virtual:pwa-register/react` para la versión de un solo archivo HTML
 * (`npm run build:html`): abierta como archivo local no hay service worker ni
 * actualizaciones, así que los avisos de la PWA no se muestran nunca.
 */
const nada = () => undefined;
export function useRegisterSW(_opciones?: unknown) {
  return {
    needRefresh: [false, nada] as [boolean, (v: boolean) => void],
    offlineReady: [false, nada] as [boolean, (v: boolean) => void],
    updateServiceWorker: async (_recargar?: boolean) => undefined,
  };
}

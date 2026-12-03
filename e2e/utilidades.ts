import { expect, type Page } from '@playwright/test';

export const campo = (p: Page, nombre: string) => p.getByRole('textbox', { name: nombre, exact: true });

/** Comprueba que no hay errores de consola ni excepciones durante la prueba. */
export function vigilarErrores(p: Page) {
  const errores: string[] = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED/.test(m.text())) errores.push(m.text()); });
  return () => expect(errores, 'errores de consola').toEqual([]);
}

/** Descarga pulsando el botón y devuelve nombre y tamaño. */
export async function descargar(p: Page, boton: string | RegExp) {
  const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: boton }).first().click()]);
  const ruta = await d.path();
  const { statSync } = await import('node:fs');
  return { nombre: d.suggestedFilename(), bytes: statSync(ruta).size };
}

import { expect, test } from '@playwright/test';
import { campo, descargar } from './utilidades';

test('PWA: manifiesto, iconos y funcionamiento sin conexión', async ({ page, context }) => {
  await page.goto('./');
  const manifiesto = await (await page.request.get('./manifest.webmanifest')).json() as { icons: { sizes: string; purpose?: string }[] };
  expect(manifiesto.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(manifiesto.icons.some((i) => i.purpose === 'maskable')).toBe(true);

  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15_000 }).toBe(true).catch(async () => {
    await page.reload();
  });
  await context.setOffline(true);
  await page.goto('./#/mt/transformadores');
  await page.reload();
  await campo(page, 'Potencia asignada S').fill('630');
  await page.getByRole('button', { name: 'Calcular transformador' }).click();
  await expect(page.locator('dd').first()).toHaveText(/18,19/);
  await expect(page.getByText('Sin conexión')).toBeVisible();
  expect((await descargar(page, 'Memoria PDF')).bytes).toBeGreaterThan(10_000);
  await context.setOffline(false);
});

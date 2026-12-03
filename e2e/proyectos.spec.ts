import { expect, test } from '@playwright/test';
import { campo, descargar, vigilarErrores } from './utilidades';

test('proyecto: guardar, reabrir, actualizar, exportar e importar', async ({ page }) => {
  const sinErrores = vigilarErrores(page);
  page.on('dialog', (d) => void d.accept());
  await page.goto('./#/proyectos');
  await page.getByRole('button', { name: 'Nuevo proyecto' }).click();
  await campo(page, 'Nombre del proyecto').fill('Obra de prueba');
  await page.getByRole('button', { name: 'Crear proyecto' }).click();
  await expect(page.getByText('Proyecto activo')).toBeVisible();

  await page.goto('./#/bt/magnitudes');
  await campo(page, 'Potencia activa P').fill('100');
  await campo(page, 'Factor de potencia cos φ').fill('0,9');
  await page.getByRole('button', { name: 'Calcular', exact: true }).click();
  await page.getByRole('button', { name: /Guardar en proyecto/ }).click();
  await campo(page, 'Nombre del cálculo').fill('Potencia CGBT');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await page.getByRole('link', { name: 'Ver proyecto' }).click();

  await page.getByRole('link', { name: /Potencia CGBT/ }).click();
  await expect(campo(page, 'Potencia activa P')).toHaveValue('100');
  await expect(page.getByText('Resultados')).toBeVisible();
  await campo(page, 'Potencia activa P').fill('150');
  await page.getByRole('button', { name: 'Calcular', exact: true }).click();
  await page.getByRole('button', { name: /Actualizar «Potencia CGBT»/ }).click();
  await expect(page.getByText('«Potencia CGBT» actualizado')).toBeVisible();

  await page.getByRole('link', { name: 'Obra de prueba' }).click();
  await expect(page.getByText('Potencia activa P: 150 kW')).toBeVisible();
  expect((await descargar(page, 'Memoria PDF completa')).bytes).toBeGreaterThan(10_000);
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Copia de seguridad (JSON)' }).click()]);
  const ruta = await d.path();

  await page.goto('./#/proyectos');
  await page.locator('input[type=file]').setInputFiles(ruta);
  await expect(page).toHaveURL(/#\/proyectos\/.+/);
  await expect(page.getByText('Potencia CGBT')).toBeVisible();

  await page.goto('./#/historial');
  await expect(page.locator('main li').first()).toBeVisible();
  sinErrores();
});

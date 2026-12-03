import { expect, test } from '@playwright/test';
import { campo, descargar, vigilarErrores } from './utilidades';

test.describe('Módulos de cálculo', () => {
  test('todas las rutas de módulos cargan sin errores', async ({ page }) => {
    const sinErrores = vigilarErrores(page);
    await page.goto('./');
    const rutas = await page.locator('main a[href^="#/bt/"], main a[href^="#/mt/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    expect(rutas.length).toBeGreaterThanOrEqual(17);
    for (const r of rutas) {
      await page.goto(`./${r}`);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.getByRole('button', { name: /^(Calcular|Convertir|Comprobar)/ }).first()).toBeVisible();
    }
    sinErrores();
  });

  test('magnitudes: resultado, desarrollo y memorias PDF/Excel', async ({ page }) => {
    const sinErrores = vigilarErrores(page);
    await page.goto('./#/bt/magnitudes');
    await campo(page, 'Potencia activa P').fill('100');
    await campo(page, 'Factor de potencia cos φ').fill('0,9');
    await page.getByRole('button', { name: 'Calcular', exact: true }).click();
    await expect(page.locator('dd').first()).toContainText('100');
    await page.getByRole('button', { name: 'Ver desarrollo' }).click();
    await expect(page.locator('.katex').first()).toBeVisible();
    expect((await descargar(page, 'Memoria PDF')).bytes).toBeGreaterThan(10_000);
    expect((await descargar(page, 'Excel')).nombre).toMatch(/\.xlsx$/);
    // tras exportar, el desarrollo sigue mostrándose (pdfmake no debe alterar el resultado)
    await page.getByRole('button', { name: 'Ocultar desarrollo' }).click();
    await page.getByRole('button', { name: 'Ver desarrollo' }).click();
    await expect(page.getByText('Normativa y tablas utilizadas')).toBeVisible();
    sinErrores();
  });

  test('cortocircuito MT encadena con transformador y cortocircuito BT', async ({ page }) => {
    const sinErrores = vigilarErrores(page);
    await page.goto('./#/mt/cortocircuito');
    await campo(page, 'Potencia de cortocircuito S″kQ').fill('500');
    await page.getByRole('button', { name: 'Calcular cortocircuito' }).click();
    await expect(page.locator('dd').first()).toHaveText(/14,43\s*kA/);
    await page.getByRole('button', { name: 'Usar en Transformador →' }).click();
    await expect(page.getByText('Desde Cortocircuito MT')).toBeVisible();
    await expect(campo(page, 'S″k de la red MT (opcional)')).toHaveValue('500');
    await page.getByRole('button', { name: 'Calcular transformador' }).click();
    await page.getByRole('button', { name: 'Usar en Cortocircuito BT →' }).click();
    await expect(page.getByText('Desde Transformador')).toBeVisible();
    await expect(campo(page, 'Potencia del transformador')).toHaveValue('630');
    sinErrores();
  });

  test('intensidad MT al aire con agrupamiento (tabla 16)', async ({ page }) => {
    await page.goto('./#/mt/lineas-subterraneas');
    await page.getByLabel('Tipo de instalación').selectOption('aire');
    await page.getByLabel('Disposición al aire (ITC-LAT 06)').selectOption('t16');
    await campo(page, 'Nº de cables o ternos agrupados').fill('3');
    await campo(page, 'Nº de bandejas').fill('2');
    await page.getByRole('button', { name: 'Calcular intensidad admisible' }).click();
    await expect(page.locator('dd').nth(2)).toHaveText('0,93');
  });

  test('líneas aéreas: LA-110 zona B, vano 200 m (tabla de e-distribución: EDS 645 daN, flecha 4,31 m)', async ({ page }) => {
    const sinErrores = vigilarErrores(page);
    await page.goto('./#/mt/lineas-aereas');
    await page.getByLabel('Conductor', { exact: true }).selectOption('LA110');
    await page.getByLabel('Zona (ITC-LAT 07 ap. 3.1.3)').selectOption('B');
    await campo(page, 'Vanos del cantón (m)').fill('200');
    await page.getByRole('button', { name: 'Calcular tendido' }).click();
    await expect(page.locator('dd').first()).toHaveText(/64[5-7]\s*daN/);
    await expect(page.locator('dd').nth(2)).toHaveText(/4,3\d?\s*m/);
    await expect(page.getByText('Tabla de tendido (sin sobrecarga)')).toBeVisible();
    await expect(page.getByRole('row', { name: /EDS: 15 % a 15 °C ★/ })).toBeVisible();
    expect((await descargar(page, 'Memoria PDF')).bytes).toBeGreaterThan(10_000);
    sinErrores();
  });
});

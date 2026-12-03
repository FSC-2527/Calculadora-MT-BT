import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { campo } from './utilidades';

/** Auditoría WCAG 2.1 AA (axe-core): sin infracciones graves ni críticas. */
async function auditar(page: import('@playwright/test').Page, nombre: string) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const graves = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${nombre}: ${v.id} (${v.impact}) — ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
}

test('accesibilidad de las páginas principales', async ({ page }) => {
  for (const [ruta, nombre] of [['./', 'inicio'], ['./#/proyectos', 'proyectos'], ['./#/historial', 'historial'], ['./#/normativa', 'normativa'], ['./#/mt/tierra-ct', 'tierra CT']] as const) {
    await page.goto(ruta);
    await expect(page.locator('main h1')).toBeVisible();
    await auditar(page, nombre);
  }
  await page.goto('./#/bt/magnitudes');
  await campo(page, 'Potencia activa P').fill('100');
  await campo(page, 'Factor de potencia cos φ').fill('0,9');
  await page.getByRole('button', { name: 'Calcular', exact: true }).click();
  await page.getByRole('button', { name: 'Ver desarrollo' }).click();
  await auditar(page, 'resultado con desarrollo');
});

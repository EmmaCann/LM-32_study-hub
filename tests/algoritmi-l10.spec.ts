import { test, expect } from '@playwright/test';

test('Lesson 10 opens both labs at the corresponding pages of the notes', async ({ page }) => {
  await page.goto('/percorso/algoritmi-lezione-10');
  await page.locator('.desk-tabs button').filter({ hasText: 'Laboratori' }).click();
  await expect(page.locator('.desk-live-lab #operazioni-b-albero')).toBeVisible();
  const theory = page.locator('.desk-context');
  await expect(theory.locator('canvas')).toBeVisible();
  await expect(theory.getByLabel('Pagina PDF', { exact: true })).toHaveValue('1');

  await page
    .locator('.desk-lab-strip')
    .getByRole('button', { name: 'Union–Find con liste circolari' })
    .click();
  await expect(page.locator('.desk-live-lab #union-find')).toBeVisible();
  await expect(theory.getByLabel('Pagina PDF', { exact: true })).toHaveValue('5');
});

test('B-tree keys move continuously, pause, reset and respect reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/algoritmi/strutture-dati/b-alberi-union-find');
  const lab = page.locator('#operazioni-b-albero');
  const median = lab.locator('[data-tree-key="8"]');
  const initial = await median.getAttribute('transform');
  await lab.getByLabel('Velocità animazione').selectOption('1300');
  await lab.getByRole('button', { name: 'Riproduci animazione', exact: true }).click();

  const samples = await median.evaluate(async (key, initialTransform) => {
    const values = new Set<string | null>();
    const started = performance.now();
    while (performance.now() - started < 3000) {
      await new Promise(requestAnimationFrame);
      const transform = key.getAttribute('transform');
      if (transform !== initialTransform) values.add(transform);
      if (values.size >= 4) return values.size;
    }
    return values.size;
  }, initial);
  expect(samples).toBeGreaterThanOrEqual(4);
  await lab.getByRole('button', { name: 'Pausa', exact: true }).click();
  const frozen = await median.getAttribute('transform');
  await page.waitForTimeout(220);
  await expect(median).toHaveAttribute('transform', frozen!);
  await lab.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(median).toHaveAttribute('transform', initial!);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await lab.getByRole('button', { name: 'Avanti', exact: true }).click();
  await expect(median).toHaveAttribute('transform', 'translate(343 65)');
  await lab.getByLabel('Operazione').selectOption('merge');
  await expect(lab.getByRole('heading', { name: 'Prepara la discesa' })).toBeVisible();
});

test('Union–Find shows the two counters, their common partition and the repeated-union guard', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/algoritmi/strutture-dati/b-alberi-union-find#union-find');
  await page.setViewportSize({ width: 390, height: 844 });
  const lab = page.locator('#union-find');
  const next = lab.getByRole('button', { name: 'Avanti', exact: true });
  for (let i = 0; i < 8; i++) await next.click();
  await expect(lab.locator('svg.algoritmi-l10-scene')).toContainText('totale 28');
  await expect(lab.locator('svg.algoritmi-l10-scene')).toContainText('totale 7');
  await expect(lab.getByText('La guardia lascia intatti', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  const scene = lab.locator('svg.algoritmi-l10-scene');
  const initialWidth = (await scene.boundingBox())!.width;
  await lab.getByRole('button', { name: 'Ingrandisci scena' }).click();
  expect((await scene.boundingBox())!.width).toBeGreaterThan(initialWidth);
  await expect(lab.locator('.theatre-zoom output')).toHaveText('150%');
  await lab.getByLabel('Sequenza di unioni').selectOption('balanced');
  await expect(lab.getByRole('heading', { name: 'Otto liste circolari' })).toBeVisible();
});

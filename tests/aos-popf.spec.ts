import { expect, test } from '@playwright/test';

const routes = [
  '/aos/lezione-01/flags-virtuali#if-fisico-virtuale',
  '/percorso/aos-lezione-01?view=labs',
];

for (const route of routes) {
  test(`POPF mostra la guida e segue l’IRQ in ${route}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);

    const player = page.locator('#if-fisico-virtuale');
    await expect(player.getByText('Guida al laboratorio', { exact: true })).toBeVisible();
    const irq = player.locator('[data-irq-state]');
    const step = player.getByRole('slider', { name: 'Passaggio' });
    const advance = player.getByRole('button', { name: 'Avanti', exact: true });
    await expect(irq).toHaveCount(0);
    for (let i = 0; i < 2; i++) await advance.click();
    await expect(irq).toHaveCount(0);
    await advance.click();
    await expect(irq).toHaveAttribute('data-irq-state', 'arriving');
    await advance.click();
    await expect(irq).toHaveAttribute('data-irq-state', 'pending');
    await advance.click();
    await expect(irq).toHaveAttribute('data-irq-state', 'pending');

    await player.getByRole('combobox', { name: 'Percorso POPF' }).selectOption('corretto');
    await expect(step).toHaveValue('0');
    await expect(irq).toHaveCount(0);
    for (let i = 0; i < 5; i++) await advance.click();
    await expect(irq).toHaveAttribute('data-irq-state', 'delivered');
    await expect(irq.locator('[data-moving-object="IRQ"]')).toHaveCSS('transition-duration', '0s');
    await player.getByRole('button', { name: 'Reset' }).click();
    await expect(irq).toHaveCount(0);
  });
}

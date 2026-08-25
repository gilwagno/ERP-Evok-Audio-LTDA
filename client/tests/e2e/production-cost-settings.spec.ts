import { expect, test } from '@playwright/test';

test.describe('production cost settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('evok_erp_token', 'playwright-token');
    });

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        json: { success: true, data: { id: 1, name: 'Admin', email: 'admin@evokaudio.com', role: 'admin' } },
      });
    });

    await page.route('**/api/auth/me/permissions', async (route) => {
      await route.fulfill({
        json: {
          success: true,
          data: { modules: { producao: 'approve' }, profile: { id: 1, nome: 'Admin' } },
        },
      });
    });
  });

  test('updates production costing settings in a real browser', async ({ page }) => {
    let updatePayload: Record<string, unknown> | null = null;

    await page.route('**/api/production/cost-settings', async (route) => {
      const request = route.request();
      if (request.method() === 'GET') {
        await route.fulfill({
          json: {
            success: true,
            data: {
              id: 1,
              overhead_calculation_basis: 'material_labor',
              overhead_rate_percent: '12.5',
              default_labor_rate_per_hour: '48.75',
            },
          },
        });
        return;
      }

      if (request.method() === 'PUT') {
        updatePayload = request.postDataJSON();
        await route.fulfill({ json: { success: true, data: { id: 1, ...updatePayload } } });
        return;
      }

      await route.fallback();
    });

    await page.goto('/production/cost-settings');

    await expect(page.getByRole('heading', { name: 'Configuração de Custeio' })).toBeVisible();
    await expect(page.getByLabel('Taxa padrão mão de obra (R$/h)')).toHaveValue('48.75');

    await page.getByLabel('Taxa padrão mão de obra (R$/h)').fill('55');
    await page.getByLabel('Overhead (%)').fill('15');
    await page.getByLabel('Base do overhead').selectOption('labor_only');
    await page.getByRole('button', { name: /salvar configuração/i }).click();

    await expect.poll(() => updatePayload).toMatchObject({
      overhead_calculation_basis: 'labor_only',
      overhead_rate_percent: 15,
      default_labor_rate_per_hour: 55,
    });
    await expect(page.getByText('Configuração de custeio salva.')).toBeVisible();
  });
});

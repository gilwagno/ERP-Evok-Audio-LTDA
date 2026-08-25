import { expect, test } from '@playwright/test';

const workCenter = {
  id: 7,
  code: 'BOB-01',
  name: 'Bobinadeira',
  description: 'Bobinagem voice coil',
  machines_count: 2,
  capacity_hours_per_day: '8.00',
  efficiency_factor: '0.8500',
  cost_per_hour: '75.50',
  active: true,
  shifts: [],
};

test.describe('work centers', () => {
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
          data: { modules: { centros_de_trabalho: 'approve' }, profile: { id: 1, nome: 'Admin' } },
        },
      });
    });

    await page.route('**/api/work-centers/load**', async (route) => {
      await route.fulfill({ json: { success: true, data: { horizon_days: 7, centers: [] } } });
    });
  });

  test('creates a work center with hourly cost in a real browser', async ({ page }) => {
    let createPayload: Record<string, unknown> | null = null;
    let updatePayload: Record<string, unknown> | null = null;

    await page.route('**/api/work-centers**', async (route) => {
      const request = route.request();
      const pathname = new URL(request.url()).pathname;

      if (pathname.endsWith('/api/work-centers/load')) {
        await route.fulfill({ json: { success: true, data: { horizon_days: 7, centers: [] } } });
        return;
      }

      if (request.method() === 'GET') {
        await route.fulfill({
          json: {
            success: true,
            data: [workCenter],
            pagination: { total: 1, page: 1, limit: 100, totalPages: 1 },
          },
        });
        return;
      }

      if (request.method() === 'POST') {
        createPayload = request.postDataJSON();
        await route.fulfill({ status: 201, json: { success: true, data: { ...workCenter, ...createPayload, id: 8 } } });
        return;
      }

      if (request.method() === 'PUT' && pathname.endsWith('/api/work-centers/7')) {
        updatePayload = request.postDataJSON();
        await route.fulfill({ json: { success: true, data: { ...workCenter, ...updatePayload } } });
        return;
      }

      await route.fallback();
    });

    await page.goto('/production/work-centers');

    await expect(page.getByText('BOB-01')).toBeVisible();
    await expect(page.getByText('R$ 75,50/h')).toBeVisible();

    await page.getByRole('button', { name: /novo centro de trabalho/i }).click();
    await page.getByLabel('Código').fill('col-01');
    await page.getByLabel('Nome').fill('Colagem');
    await page.getByLabel('Máquinas').fill('1');
    await page.getByLabel('Capacidade (h/dia)').fill('8');
    await page.getByLabel('Eficiência (0–1)').fill('0.9');
    await page.getByLabel('Custo/hora (R$)').fill('64.25');
    await page.getByRole('button', { name: /criar centro de trabalho/i }).click();

    await expect.poll(() => createPayload).toMatchObject({
      code: 'col-01',
      name: 'Colagem',
      cost_per_hour: 64.25,
    });

    await page.getByTitle('Editar').click();
    await expect(page.getByLabel('Custo/hora (R$)')).toHaveValue('75.5');
    await page.getByLabel('Custo/hora (R$)').fill('88.25');
    await page.getByRole('button', { name: /salvar alterações/i }).click();

    await expect.poll(() => updatePayload).toMatchObject({
      cost_per_hour: 88.25,
    });
  });
});

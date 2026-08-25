import { expect, test } from '@playwright/test';

test.describe('Estrutura de Produto (BOM)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('evok_erp_token', 'playwright-token');
    });

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({ json: { success: true, data: { id: 1, name: 'Engenharia', email: 'eng@evokaudio.com', role: 'operator' } } });
    });
    await page.route('**/api/auth/me/permissions', async (route) => {
      await route.fulfill({ json: { success: true, data: { modules: { bom: 'operate' }, profile: { id: 1, nome: 'Engenharia' } } } });
    });
  });

  test('pesquisa produto e calcula a explosão na quantidade escolhida em browser real', async ({ page }) => {
    let explosionQuantity: string | null = null;
    let productSearch: string | null = null;
    await page.route(/\/api\/engineering\/bom(?:[/?]|$)/, async (route) => {
      const request = route.request();
      const url = new URL(request.url());

      if (url.pathname.endsWith('/api/engineering/bom/1/explode')) {
        explosionQuantity = url.searchParams.get('qty');
        await route.fulfill({
          json: {
            success: true,
            data: {
              bom_id: 1,
              product_id: 10,
              product_name: 'Alto-falante 12',
              requested_quantity: Number(explosionQuantity),
              total_cost: 120,
              components: [{ component_id: 20, component_name: 'Bobina', component_code: 'BOB-01', quantity: 6, unit_cost: 20, total_cost: 120, stock_available: 10 }],
            },
          },
        });
        return;
      }

      await route.fulfill({
        json: {
          success: true,
          data: [
            { id: 1, product_id: 10, product: { id: 10, code: 'AF-12', name: 'Alto-falante 12' }, revision: '02', status: 'active' },
            { id: 2, product_id: 11, product: { id: 11, code: 'SUB-01', name: 'Conjunto magnético' }, revision: '01', status: 'superseded' },
          ],
          pagination: { total: 2, page: 1, limit: 20, totalPages: 1 },
        },
      });
    });

    await page.route(/\/api\/products(?:\?|$)/, async (route) => {
      productSearch = new URL(route.request().url()).searchParams.get('search');
      await route.fulfill({
        json: {
          success: true,
          data: [{ id: 10, code: 'AF-12', name: 'Alto-falante 12', price: '0', cost_price: '0', quantity: '0', min_quantity: '0', status: 'active', unit: 'UN' }],
          pagination: { total: 1, page: 1, limit: 50, totalPages: 1 },
        },
      });
    });

    await page.goto('/production/bom', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Estrutura de produto (BOM)' })).toBeVisible();
    await expect(page.getByText('Ativa')).toBeVisible();
    await expect(page.getByText('Substituída')).toBeVisible();

    await page.getByLabel('Quantidade para explosão').fill('3');
    await page.getByRole('button', { name: 'Ver explosão' }).first().click();

    await expect.poll(() => explosionQuantity).toBe('3');
    await expect(page.getByText('Bobina')).toBeVisible();

    await page.getByRole('button', { name: 'Fechar' }).click();
    await page.getByRole('button', { name: /nova estrutura/i }).click();
    await page.getByLabel('Buscar produto').fill('AF-12');
    await expect.poll(() => productSearch).toBe('AF-12');
  });

  test('cria uma estrutura nova clicando em cada botão do fluxo em browser real', async ({ page }) => {
    let createRequestBody: unknown = null;

    await page.route(/\/api\/engineering\/bom(?:[/?]|$)/, async (route) => {
      const request = route.request();

      if (request.method() === 'POST') {
        createRequestBody = request.postDataJSON();
        await route.fulfill({
          json: { success: true, data: { bom: { id: 3, product_id: 10, revision: '01', status: 'active' }, items: [] } },
        });
        return;
      }

      await route.fulfill({
        json: {
          success: true,
          data: [{ id: 1, product_id: 10, product: { id: 10, code: 'AF-12', name: 'Alto-falante 12' }, revision: '02', status: 'active' }],
          pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
        },
      });
    });

    await page.route(/\/api\/products(?:\?|$)/, async (route) => {
      await route.fulfill({
        json: {
          success: true,
          data: [
            { id: 10, code: 'AF-12', name: 'Alto-falante 12', price: '0', cost_price: '0', quantity: '0', min_quantity: '0', status: 'active', unit: 'UN' },
            { id: 20, code: 'BOB-01', name: 'Bobina', price: '0', cost_price: '20', quantity: '10', min_quantity: '0', status: 'active', unit: 'UN' },
          ],
          pagination: { total: 2, page: 1, limit: 50, totalPages: 1 },
        },
      });
    });

    await page.goto('/production/bom', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /nova estrutura/i }).click();

    // Clica em "Criar estrutura" vazio primeiro — o botão precisa existir e
    // recusar o submit com erro visível, não falhar silenciosamente.
    await page.getByRole('button', { name: 'Criar estrutura' }).click();
    await expect(page.getByText('Selecione o produto acabado.')).toBeVisible();
    await expect(page.getByText('Selecione um componente.')).toBeVisible();

    await page.getByLabel('Produto acabado').selectOption('10');

    // "Adicionar componente" precisa de fato adicionar uma segunda linha —
    // e "Remover componente" precisa de fato removê-la, não só existir na tela.
    await page.getByRole('button', { name: 'Adicionar componente' }).click();
    await expect(page.getByRole('button', { name: 'Remover componente' })).toHaveCount(2);
    await page.getByRole('button', { name: 'Remover componente' }).last().click();
    await expect(page.getByRole('button', { name: 'Remover componente' })).toHaveCount(1);

    await page.getByLabel('Componente', { exact: true }).selectOption('20');
    await page.getByLabel('Quantidade do componente').fill('6');
    await page.getByRole('button', { name: 'Criar estrutura' }).click();

    await expect.poll(() => createRequestBody).toEqual({
      product_id: 10,
      items: [{ component_product_id: 20, quantity: 6 }],
    });
    // Sucesso fecha o diálogo — se o handler de submit não disparasse a
    // chamada certa, o diálogo ficaria aberto com o erro de negócio da API.
    await expect(page.getByRole('dialog')).not.toBeVisible();
  });
});

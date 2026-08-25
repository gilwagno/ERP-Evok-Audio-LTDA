import { expect, test } from '@playwright/test';

test.describe('public routes', () => {
  test('renders the institutional landing page and links to login', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('link', { name: /evok áudio/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /som profissional/i })).toBeVisible();

    const loginLink = page.getByRole('link', { name: /acessar o sistema/i }).first();
    await expect(loginLink).toBeVisible();
    await loginLink.click();

    await expect(page).toHaveURL(/\/login$/);
  });

  test('renders login form validation in a real browser', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByText('Acessar o sistema')).toBeVisible();
    await expect(page.getByLabel('E-mail')).toBeVisible();
    await expect(page.getByLabel('Senha')).toBeVisible();

    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.getByText('Informe um e-mail válido.')).toBeVisible();
    await expect(page.getByText('Informe a senha.')).toBeVisible();
  });
});

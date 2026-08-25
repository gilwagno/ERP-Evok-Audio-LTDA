import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as bomApi from '@/api/bom';
import * as productsApi from '@/api/products';
import BomPage from './BomPage';

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ hasRole: (...roles: string[]) => roles.includes('admin') }),
}));
vi.mock('@/api/bom');
vi.mock('@/api/products');

const mockedBomApi = vi.mocked(bomApi);
const mockedProductsApi = vi.mocked(productsApi);

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BomPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedBomApi.listBoms.mockResolvedValue({
    success: true,
    data: [
      { id: 1, product_id: 10, product: { id: 10, code: 'AF-12', name: 'Alto-falante 12' }, revision: '02', status: 'active' },
      { id: 2, product_id: 11, product: { id: 11, code: 'SUB-01', name: 'Conjunto magnético' }, revision: '01', status: 'superseded' },
    ],
    pagination: { total: 2, page: 1, limit: 20, totalPages: 1 },
  });
  mockedProductsApi.listProducts.mockResolvedValue({
    success: true,
    data: [{ id: 10, code: 'AF-12', name: 'Alto-falante 12', price: '0', cost_price: '0', quantity: '0', min_quantity: '0', status: 'active', unit: 'UN' }],
    pagination: { total: 1, page: 1, limit: 50, totalPages: 1 },
  });
  mockedBomApi.explodeBom.mockResolvedValue({
    bom_id: 1,
    product_id: 10,
    product_name: 'Alto-falante 12',
    requested_quantity: 3,
    total_cost: 120,
    components: [{ component_id: 20, component_name: 'Bobina', component_code: 'BOB-01', quantity: 6, unit_cost: 20, total_cost: 120, stock_available: 10 }],
  });
});

describe('BomPage', () => {
  it('exibe todos os status sem reduzir histórico a "inativa"', async () => {
    renderPage();

    expect(await screen.findByText('Ativa')).toBeInTheDocument();
    expect(screen.getByText('Substituída')).toBeInTheDocument();
  });

  it('pesquisa produtos e explode a BOM na quantidade informada', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Alto-falante 12');
    await user.clear(screen.getByLabelText('Quantidade para explosão'));
    await user.type(screen.getByLabelText('Quantidade para explosão'), '3');
    await user.click(screen.getAllByRole('button', { name: 'Ver explosão' })[0]);

    await waitFor(() => expect(mockedBomApi.explodeBom).toHaveBeenCalledWith(1, 3));
    expect(await screen.findByText('Bobina')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Fechar' }));
    await user.click(screen.getByRole('button', { name: /nova estrutura/i }));
    await user.type(screen.getByLabelText('Buscar produto'), 'AF-12');
    await waitFor(() => expect(mockedProductsApi.listProducts).toHaveBeenLastCalledWith({ search: 'AF-12', limit: 50 }));
  });
});

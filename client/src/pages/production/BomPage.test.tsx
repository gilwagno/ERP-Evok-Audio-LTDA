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
    // Custo unitário, custo total do componente e custo total da produção
    // vêm da API (BomExplosion) mas não eram exibidos em lugar nenhum.
    expect(screen.getByText('R$ 20,00')).toBeInTheDocument();
    expect(screen.getAllByText('R$ 120,00').length).toBeGreaterThan(0);
    expect(screen.getByText(/Custo total da produção/)).toBeInTheDocument();
    // stock_available (10) >= quantity (6): sem alerta de falta.
    expect(screen.queryByText(/insuficiente/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Fechar' }));
    await user.click(screen.getByRole('button', { name: /nova estrutura/i }));
    await user.type(screen.getByLabelText('Buscar produto'), 'AF-12');
    await waitFor(() => expect(mockedProductsApi.listProducts).toHaveBeenLastCalledWith({ search: 'AF-12', limit: 50 }));
  });

  it('alerta estoque insuficiente quando a explosão pede mais do que há disponível', async () => {
    const user = userEvent.setup();
    mockedBomApi.explodeBom.mockResolvedValueOnce({
      bom_id: 1,
      product_id: 10,
      product_name: 'Alto-falante 12',
      requested_quantity: 50,
      total_cost: 1000,
      components: [
        { component_id: 20, component_name: 'Bobina', component_code: 'BOB-01', quantity: 300, unit_cost: 20, total_cost: 6000, stock_available: 10 },
      ],
    });

    renderPage();

    await screen.findByText('Alto-falante 12');
    await user.click(screen.getAllByRole('button', { name: 'Ver explosão' })[0]);

    expect(await screen.findByText(/insuficiente/)).toBeInTheDocument();
  });

  it('envia a perda percentual do componente quando informada, e omite quando em branco', async () => {
    const user = userEvent.setup();
    mockedBomApi.createBom.mockResolvedValue({ id: 3, product_id: 10, revision: '01', status: 'active' });

    renderPage();

    await user.click(screen.getByRole('button', { name: /nova estrutura/i }));
    await screen.findAllByRole('option', { name: /Alto-falante 12/ });

    await user.selectOptions(screen.getByLabelText('Produto acabado'), '10');
    await user.selectOptions(screen.getByLabelText('Componente', { exact: true }), '10');
    const quantityInput = screen.getAllByPlaceholderText('Qtd.')[0];
    await user.clear(quantityInput);
    await user.type(quantityInput, '4');
    await user.type(screen.getByLabelText('Perda percentual do componente'), '7.5');
    await user.click(screen.getByRole('button', { name: 'Criar estrutura' }));

    await waitFor(() => expect(mockedBomApi.createBom).toHaveBeenCalled());
    expect(mockedBomApi.createBom.mock.calls[0][0]).toEqual({
      product_id: 10,
      items: [{ component_product_id: 10, quantity: 4, scrap_percentage: 7.5 }],
    });
  });

  it('bloqueia a criação sem produto/componente selecionados e mostra os erros de validação', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /nova estrutura/i }));
    await user.click(screen.getByRole('button', { name: 'Criar estrutura' }));

    expect(await screen.findByText('Selecione o produto acabado.')).toBeInTheDocument();
    expect(screen.getByText('Selecione um componente.')).toBeInTheDocument();
    expect(mockedBomApi.createBom).not.toHaveBeenCalled();
  });

  it('cria uma estrutura nova com produto, componente e quantidade informados', async () => {
    const user = userEvent.setup();
    mockedBomApi.createBom.mockResolvedValue({ id: 3, product_id: 10, revision: '01', status: 'draft' });

    renderPage();

    await user.click(screen.getByRole('button', { name: /nova estrutura/i }));
    await screen.findAllByRole('option', { name: /Alto-falante 12/ });

    await user.selectOptions(screen.getByLabelText('Produto acabado'), '10');
    await user.selectOptions(screen.getByLabelText('Componente'), '10');
    const quantityInput = screen.getAllByPlaceholderText('Qtd.')[0];
    await user.clear(quantityInput);
    await user.type(quantityInput, '4');
    await user.click(screen.getByRole('button', { name: 'Criar estrutura' }));

    await waitFor(() => expect(mockedBomApi.createBom).toHaveBeenCalled());
    expect(mockedBomApi.createBom.mock.calls[0][0]).toEqual({
      product_id: 10,
      items: [{ component_product_id: 10, quantity: 4 }],
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('exibe o erro de negócio da API (ex.: ciclo de auto-referência) sem fechar o diálogo', async () => {
    const user = userEvent.setup();
    mockedBomApi.createBom.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: 'O produto não pode ser componente da própria estrutura.' } },
    });

    renderPage();

    await user.click(screen.getByRole('button', { name: /nova estrutura/i }));
    await screen.findAllByRole('option', { name: /Alto-falante 12/ });

    await user.selectOptions(screen.getByLabelText('Produto acabado'), '10');
    await user.selectOptions(screen.getByLabelText('Componente'), '10');
    await user.click(screen.getByRole('button', { name: 'Criar estrutura' }));

    expect(await screen.findByText('O produto não pode ser componente da própria estrutura.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as financialApi from '@/api/financial';
import { DailyCashFlowProjectionTab } from './DailyCashFlowProjectionTab';

vi.mock('@/api/financial');

const mockedApi = vi.mocked(financialApi);

const POSITIVE_PROJECTION: financialApi.DailyCashFlowProjection = {
  horizon_days: 30,
  opening_balance: 1000,
  overdue: { receivable: 200, payable: 100 },
  series: [
    { date: '2026-08-25', day_index: 0, receivable: 500, payable: 300, net: 200, balance: 1200 },
    { date: '2026-08-26', day_index: 1, receivable: 0, payable: 100, net: -100, balance: 1100 },
  ],
  summary: { lowest_balance: { date: '2026-08-26', balance: 1100 }, final_balance: 1250 },
};

const NEGATIVE_PROJECTION: financialApi.DailyCashFlowProjection = {
  horizon_days: 30,
  opening_balance: 1000,
  overdue: { receivable: 0, payable: 500 },
  series: [
    { date: '2026-08-25', day_index: 0, receivable: 0, payable: 1000, net: -1000, balance: 0 },
    { date: '2026-08-26', day_index: 1, receivable: 0, payable: 800, net: -800, balance: -800 },
  ],
  summary: { lowest_balance: { date: '2026-08-26', balance: -800 }, final_balance: -800 },
};

function renderTab() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <DailyCashFlowProjectionTab />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedApi.getDailyCashFlowProjection.mockResolvedValue(POSITIVE_PROJECTION);
});

describe('DailyCashFlowProjectionTab', () => {
  it('renderiza a projeção diária, com saldo final e menor saldo, sem alerta quando o saldo permanece positivo', async () => {
    renderTab();

    expect(await screen.findByText('Saldo final projetado')).toBeInTheDocument();
    expect(screen.getByText('R$ 1.250,00')).toBeInTheDocument();
    expect(screen.getAllByText('R$ 1.100,00').length).toBeGreaterThan(0); // menor saldo (card + linha destacada)
    expect(screen.getByText('em 26/08/2026')).toBeInTheDocument();
    expect(screen.queryByText(/Atenção: o saldo projetado fica negativo/)).not.toBeInTheDocument();
  });

  it('exibe o alerta de saldo negativo e destaca o dia de menor saldo quando a projeção fica negativa', async () => {
    mockedApi.getDailyCashFlowProjection.mockResolvedValue(NEGATIVE_PROJECTION);
    renderTab();

    expect(await screen.findByText(/Atenção: o saldo projetado fica negativo em 26\/08\/2026/)).toBeInTheDocument();
    expect(screen.getByText('menor saldo')).toBeInTheDocument();
    expect(screen.getAllByText('-R$ 800,00').length).toBeGreaterThan(0);
  });

  it('exibe estado de carregamento e depois a mensagem de erro quando a API falha', async () => {
    mockedApi.getDailyCashFlowProjection.mockRejectedValue(new Error('network'));
    renderTab();

    expect(screen.getByText('Carregando projeção diária...')).toBeInTheDocument();
    expect(await screen.findByText('Não foi possível carregar a projeção diária de caixa. Tente novamente.')).toBeInTheDocument();
  });

  it('recarrega a projeção ao alterar o saldo inicial informado pelo usuário', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('Saldo final projetado');
    const openingBalanceInput = screen.getByLabelText('Saldo inicial');
    await user.clear(openingBalanceInput);
    await user.type(openingBalanceInput, '2500');

    await waitFor(() =>
      expect(mockedApi.getDailyCashFlowProjection).toHaveBeenLastCalledWith({ days: 30, opening_balance: 2500 }),
    );
  });

  it('recarrega a projeção ao trocar o horizonte de dias', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('Saldo final projetado');
    await user.selectOptions(screen.getByLabelText('Horizonte'), '90');

    await waitFor(() =>
      expect(mockedApi.getDailyCashFlowProjection).toHaveBeenLastCalledWith({ days: 90, opening_balance: 0 }),
    );
  });

  it('trata saldo inicial não numérico como zero, sem travar a consulta', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('Saldo final projetado');
    const openingBalanceInput = screen.getByLabelText('Saldo inicial');
    await user.clear(openingBalanceInput);
    await user.type(openingBalanceInput, 'abc');

    await waitFor(() =>
      expect(mockedApi.getDailyCashFlowProjection).toHaveBeenLastCalledWith({ days: 30, opening_balance: 0 }),
    );
  });

  it('exibe as linhas da série diária com entradas, saídas e saldo acumulado', async () => {
    renderTab();

    await screen.findByText('Saldo final projetado');
    expect(screen.getByText('(hoje)')).toBeInTheDocument();
    expect(screen.getByText('R$ 500,00')).toBeInTheDocument();
    expect(screen.getByText('R$ 300,00')).toBeInTheDocument();
  });
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as financialApi from '@/api/financial';
import FinancialPage from './FinancialPage';

let currentRoles: string[] = ['admin'];
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ hasRole: (...roles: string[]) => roles.some((role) => currentRoles.includes(role)) }),
}));

vi.mock('@/api/financial');

const mockedApi = vi.mocked(financialApi);

const PAYABLE: financialApi.AccountPayable = {
  id: 1,
  description: 'Aluguel do galpão',
  amount: '1500.00',
  amount_paid: '0.00',
  due_date: '2026-09-10',
  status: 'pending',
  supplier_id: null,
  invoice_type: 'nfe',
  cost_center_id: 1,
};

const RECEIVABLE: financialApi.AccountReceivable = {
  id: 2,
  amount: '2500.00',
  amount_paid: '0.00',
  due_date: '2026-09-15',
  status: 'pending',
  customer_id: 3,
  sale_id: null,
  cost_center_id: null,
};

const COST_CENTER: financialApi.CostCenter = { id: 1, code: 'ADM', name: 'Administrativo', description: null, active: true };

const CASH_FLOW_PROJECTION: financialApi.CashFlowProjection = {
  horizon_days: 30,
  totals: { receivable: 2500, payable: 1500, net: 1000, overdue_receivable: 0, overdue_payable: 0 },
  due_next_7_days: { receivable: 0, payable: 0 },
  weeks: [
    { week_start: '2026-08-24', week_end: '2026-08-30', receivable: 2500, payable: 1500, net: 1000, cumulative_net: 1000 },
  ],
};
// `totals.net` (1000) e `weeks[0].cumulative_net` (1000) têm o mesmo valor de
// negócio (uma única semana no horizonte), então o mesmo texto formatado
// aparece duas vezes na tela — os testes usam `getAllByText` para esse valor.

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <FinancialPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  currentRoles = ['admin'];

  mockedApi.listPayables.mockResolvedValue({
    success: true,
    data: [PAYABLE],
    pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
  });
  mockedApi.listReceivables.mockResolvedValue({
    success: true,
    data: [RECEIVABLE],
    pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
  });
  mockedApi.listCostCenters.mockResolvedValue({
    success: true,
    data: [COST_CENTER],
    pagination: { total: 1, page: 1, limit: 100, totalPages: 1 },
  });
  mockedApi.getCashFlowProjection.mockResolvedValue(CASH_FLOW_PROJECTION);
  mockedApi.createPayable.mockResolvedValue({ ...PAYABLE, id: 9 });
  mockedApi.payPayable.mockResolvedValue({ ...PAYABLE, status: 'paid', amount_paid: '1500.00' });
  mockedApi.receivePayment.mockResolvedValue({ ...RECEIVABLE, status: 'paid', amount_paid: '2500.00' });
  mockedApi.updatePayableCostCenter.mockResolvedValue({ ...PAYABLE, cost_center_id: null });
  mockedApi.updateReceivableCostCenter.mockResolvedValue({ ...RECEIVABLE, cost_center_id: 1 });

  // Consultadas apenas quando o usuário troca de aba, mas mantidas com
  // resposta válida em todos os testes para evitar acoplamento com a ordem
  // dos `it()`.
  mockedApi.getCostCenterReport.mockResolvedValue({
    period: { from: '2026-08-01', to: '2026-08-25' },
    groups: [],
    totals: { receivable: { open: 0, realized: 0 }, payable: { open: 0, realized: 0 } },
  });
  mockedApi.getDailyCashFlowProjection.mockResolvedValue({
    horizon_days: 30,
    opening_balance: 0,
    overdue: { receivable: 0, payable: 0 },
    series: [],
    summary: { lowest_balance: { date: '2026-08-25', balance: 0 }, final_balance: 0 },
  });
  mockedApi.listBankStatements.mockResolvedValue({
    success: true,
    data: [],
    pagination: { total: 0, page: 1, limit: 50, totalPages: 0 },
  });
});

describe('FinancialPage', () => {
  it('renderiza a aba de contas a pagar/receber por padrão, sem erro', async () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Financeiro' })).toBeInTheDocument();
    expect(await screen.findByText('Aluguel do galpão')).toBeInTheDocument();
    expect(screen.getByText('R$ 1500.00')).toBeInTheDocument();
    expect(screen.getByText('R$ 2500.00')).toBeInTheDocument();
  });

  it('bloqueia a criação de conta a pagar com campos obrigatórios vazios e mostra os erros', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Aluguel do galpão');
    await user.click(screen.getByRole('button', { name: /nova conta a pagar/i }));
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText('Informe a descrição.')).toBeInTheDocument();
    expect(screen.getByText('Informe o vencimento.')).toBeInTheDocument();
    expect(mockedApi.createPayable).not.toHaveBeenCalled();
  });

  it('cria uma conta a pagar deixando "Tipo de nota" e "Centro de custo" no padrão (regressão do bug de validação silenciosa)', async () => {
    // Antes da correção, `invoice_type`/`cost_center_id` eram validados por
    // zod como `""` (não `undefined`) quando deixados no valor padrão do
    // <select>, e a validação falhava sem exibir nenhum erro na tela —
    // createPayable nunca era chamado e o usuário não tinha pista do motivo.
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Aluguel do galpão');
    await user.click(screen.getByRole('button', { name: /nova conta a pagar/i }));
    await user.type(screen.getByLabelText('Descrição'), 'Conta de luz');
    await user.type(screen.getByLabelText('Valor'), '350');
    await user.type(screen.getByLabelText('Vencimento'), '2026-10-05');
    // Tipo de nota e Centro de custo permanecem em "Não informado"/"Sem centro de custo" (padrão).

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    await waitFor(() => expect(mockedApi.createPayable).toHaveBeenCalledTimes(1));
    expect(mockedApi.createPayable.mock.calls[0][0]).toEqual({
      description: 'Conta de luz',
      amount: 350,
      due_date: '2026-10-05',
      invoice_type: undefined,
      cost_center_id: undefined,
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('exibe o erro de negócio da API ao criar conta a pagar, sem fechar o diálogo', async () => {
    const user = userEvent.setup();
    mockedApi.createPayable.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: 'Já existe uma conta a pagar idêntica neste vencimento.' } },
    });
    renderPage();

    await screen.findByText('Aluguel do galpão');
    await user.click(screen.getByRole('button', { name: /nova conta a pagar/i }));
    await user.type(screen.getByLabelText('Descrição'), 'Conta duplicada');
    await user.type(screen.getByLabelText('Valor'), '100');
    await user.type(screen.getByLabelText('Vencimento'), '2026-10-05');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText('Já existe uma conta a pagar idêntica neste vencimento.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('registra o pagamento de uma conta a pagar com o valor informado no prompt', async () => {
    const user = userEvent.setup();
    const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('750,50');
    renderPage();

    await screen.findByText('Aluguel do galpão');
    await user.click(screen.getByRole('button', { name: 'Registrar pagamento' }));

    await waitFor(() => expect(mockedApi.payPayable).toHaveBeenCalledWith(1, 750.5));
    promptSpy.mockRestore();
  });

  it('não registra pagamento quando o prompt é cancelado', async () => {
    const user = userEvent.setup();
    const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue(null);
    renderPage();

    await screen.findByText('Aluguel do galpão');
    await user.click(screen.getByRole('button', { name: 'Registrar pagamento' }));

    expect(mockedApi.payPayable).not.toHaveBeenCalled();
    promptSpy.mockRestore();
  });

  it('registra o recebimento de uma conta a receber quitando o valor total ao deixar o prompt em branco', async () => {
    const user = userEvent.setup();
    const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('');
    renderPage();

    await screen.findByText('R$ 2500.00');
    await user.click(screen.getByRole('button', { name: 'Registrar recebimento' }));

    await waitFor(() => expect(mockedApi.receivePayment).toHaveBeenCalledWith(2, 2500));
    promptSpy.mockRestore();
  });

  it('exibe erro ao carregar contas a pagar e a receber', async () => {
    mockedApi.listPayables.mockRejectedValue(new Error('network'));
    mockedApi.listReceivables.mockRejectedValue(new Error('network'));
    renderPage();

    expect(await screen.findByText('Não foi possível carregar as contas a pagar. Tente novamente.')).toBeInTheDocument();
    expect(screen.getByText('Não foi possível carregar as contas a receber. Tente novamente.')).toBeInTheDocument();
  });

  it('restringe a criação e o registro de pagamento para perfis sem escrita no financeiro', async () => {
    currentRoles = ['financial'];
    renderPage();

    await screen.findByText('Aluguel do galpão');
    expect(screen.queryByRole('button', { name: /nova conta a pagar/i })).not.toBeInTheDocument();
    expect(screen.getByText('Criação de contas restrita aos perfis com escrita no módulo Financeiro.')).toBeInTheDocument();
    expect(screen.getAllByText('Somente leitura').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Registrar pagamento' })).not.toBeInTheDocument();
  });

  it('exibe a projeção de fluxo de caixa semanal e permite trocar o horizonte', async () => {
    const user = userEvent.setup();
    renderPage();

    expect((await screen.findAllByText('R$ 1.000,00')).length).toBeGreaterThan(0); // saldo projetado (net)
    expect(screen.getByText(/24\/08–30\/08/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Horizonte'), '60');
    await waitFor(() => expect(mockedApi.getCashFlowProjection).toHaveBeenLastCalledWith(60));
  });

  it('não deixa vazamento: cada aba renderiza o componente correspondente ao clicar', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Aluguel do galpão');

    await user.click(screen.getByRole('button', { name: 'Centros de custo' }));
    expect(await screen.findByText('Centros de Custo')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Projeção de caixa' }));
    expect(await screen.findByText('Projeção de caixa (série diária)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Conciliação' }));
    expect(await screen.findByText('Extratos importados (OFX)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Contas a pagar/receber' }));
    expect(await screen.findByText('Aluguel do galpão')).toBeInTheDocument();
  });
});

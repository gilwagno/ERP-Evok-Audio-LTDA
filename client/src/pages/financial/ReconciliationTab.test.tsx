import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as financialApi from '@/api/financial';
import { ReconciliationTab } from './ReconciliationTab';

let currentRoles: string[] = ['admin'];
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ hasRole: (...roles: string[]) => roles.some((role) => currentRoles.includes(role)) }),
}));

vi.mock('@/api/financial');

const mockedApi = vi.mocked(financialApi);

const STATEMENT: financialApi.BankStatement = {
  id: 10,
  filename: 'extrato-agosto.ofx',
  bank_name: 'Banco Evok',
  account_number: '1234-5',
  period_start: '2026-08-01',
  period_end: '2026-08-25',
  imported_by: 1,
};

const PENDING_ENTRY: financialApi.BankStatementEntry = {
  id: 100,
  statement_id: 10,
  entry_date: '2026-08-10',
  amount: '1500.00',
  description: 'Pagamento aluguel',
  fitid: 'FIT-1',
  status: 'pending',
  matched_payable_id: null,
  matched_receivable_id: null,
  matched_by: null,
  matched_at: null,
};

const MATCHED_ENTRY: financialApi.BankStatementEntry = {
  id: 101,
  statement_id: 10,
  entry_date: '2026-08-12',
  amount: '2500.00',
  description: 'Recebimento cliente',
  fitid: 'FIT-2',
  status: 'matched',
  matched_payable_id: null,
  matched_receivable_id: 55,
  matched_by: 1,
  matched_at: '2026-08-12T10:00:00Z',
};

const SUGGESTION_GROUP: financialApi.MatchSuggestionGroup = {
  entry: PENDING_ENTRY,
  suggestions: [
    {
      type: 'payable',
      id: 77,
      description: 'Conta de aluguel',
      due_date: '2026-08-10',
      remaining_amount: 1500,
      date_diff_days: 0,
      amount_diff_cents: 0,
    },
  ],
};

function renderTab() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ReconciliationTab />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  currentRoles = ['admin'];

  mockedApi.listBankStatements.mockResolvedValue({
    success: true,
    data: [STATEMENT],
    pagination: { total: 1, page: 1, limit: 50, totalPages: 1 },
  });
  mockedApi.listBankStatementEntries.mockResolvedValue([PENDING_ENTRY, MATCHED_ENTRY]);
  mockedApi.getReconciliationSuggestions.mockResolvedValue([SUGGESTION_GROUP]);
  mockedApi.importBankStatement.mockResolvedValue({
    statement: { ...STATEMENT, id: 20, filename: 'novo-extrato.ofx' },
    entries_created: 5,
    duplicates_skipped: 0,
    total_in_file: 5,
  });
  mockedApi.matchBankStatementEntry.mockResolvedValue({ entry: { ...PENDING_ENTRY, status: 'matched', matched_payable_id: 77 } });
  mockedApi.ignoreBankStatementEntry.mockResolvedValue({ ...PENDING_ENTRY, status: 'ignored' });
  mockedApi.unmatchBankStatementEntry.mockResolvedValue({ ...MATCHED_ENTRY, status: 'pending', matched_receivable_id: null });
});

describe('ReconciliationTab', () => {
  it('renderiza os extratos importados e os lançamentos do extrato selecionado por padrão', async () => {
    renderTab();

    expect(await screen.findByText('extrato-agosto.ofx')).toBeInTheDocument();
    expect(await screen.findByText('Pagamento aluguel')).toBeInTheDocument();
    expect(screen.getByText('Recebimento cliente')).toBeInTheDocument();
    expect(screen.getAllByText('Pendente').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Conciliado').length).toBeGreaterThan(0); // badge do lançamento + botão de filtro
  });

  it('exibe erro ao carregar extratos e lançamentos', async () => {
    mockedApi.listBankStatements.mockRejectedValue(new Error('network'));
    renderTab();

    expect(await screen.findByText('Não foi possível carregar os extratos importados. Tente novamente.')).toBeInTheDocument();
  });

  it('importa um novo extrato OFX e seleciona automaticamente o extrato importado', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('extrato-agosto.ofx');
    const file = new File(['ofx-content'], 'novo-extrato.ofx', { type: 'application/octet-stream' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, file);

    await waitFor(() => expect(mockedApi.importBankStatement).toHaveBeenCalledTimes(1));
    expect(mockedApi.importBankStatement.mock.calls[0][0]).toBe(file);
    await waitFor(() =>
      expect(mockedApi.listBankStatementEntries).toHaveBeenLastCalledWith(20, undefined),
    );
  });

  it('exibe o erro de negócio ao falhar a importação do extrato (ex.: arquivo corrompido)', async () => {
    const user = userEvent.setup();
    mockedApi.importBankStatement.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: { message: 'Arquivo OFX inválido ou corrompido.' } } },
    });
    renderTab();

    await screen.findByText('extrato-agosto.ofx');
    const file = new File(['bad'], 'ruim.ofx', { type: 'application/octet-stream' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, file);

    expect(await screen.findByText('Arquivo OFX inválido ou corrompido.')).toBeInTheDocument();
  });

  it('concilia um lançamento pendente a partir de uma sugestão automática (operação crítica do domínio)', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('Pagamento aluguel');
    expect(await screen.findByText(/Conta de aluguel|Pagar #77/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Conciliar' }));

    await waitFor(() =>
      expect(mockedApi.matchBankStatementEntry).toHaveBeenCalledWith(100, { payableId: 77 }),
    );
  });

  it('exibe o erro de negócio ao falhar a conciliação de um lançamento', async () => {
    const user = userEvent.setup();
    mockedApi.matchBankStatementEntry.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: { message: 'O valor do lançamento não corresponde ao título selecionado.' } } },
    });
    renderTab();

    await screen.findByText('Pagamento aluguel');
    await user.click(screen.getByRole('button', { name: 'Conciliar' }));

    expect(await screen.findByText('O valor do lançamento não corresponde ao título selecionado.')).toBeInTheDocument();
  });

  it('ignora um lançamento pendente e desfaz a conciliação de um lançamento já conciliado', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('Pagamento aluguel');
    await user.click(screen.getByTitle('Ignorar (nada a conciliar)'));
    await waitFor(() => expect(mockedApi.ignoreBankStatementEntry).toHaveBeenCalledWith(100));

    await user.click(screen.getByTitle('Desfazer conciliação'));
    await waitFor(() => expect(mockedApi.unmatchBankStatementEntry).toHaveBeenCalledWith(101));
  });

  it('filtra os lançamentos por status ao clicar no botão de status', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('Pagamento aluguel');
    await user.click(screen.getByRole('button', { name: 'Conciliado' }));

    await waitFor(() => expect(mockedApi.listBankStatementEntries).toHaveBeenLastCalledWith(10, 'matched'));
  });

  it('restringe upload, conciliação e ações de lançamento para perfis sem escrita no financeiro', async () => {
    currentRoles = ['financial'];
    renderTab();

    await screen.findByText('extrato-agosto.ofx');
    expect(screen.queryByRole('button', { name: /importar extrato/i })).not.toBeInTheDocument();
    await screen.findByText('Pagamento aluguel');
    expect(screen.queryByRole('button', { name: 'Conciliar' })).not.toBeInTheDocument();
    expect(screen.queryByTitle('Ignorar (nada a conciliar)')).not.toBeInTheDocument();
  });
});

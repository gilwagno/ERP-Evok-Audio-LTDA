import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as hrApi from '@/api/hr';
import * as employeesApi from '@/api/employees';
import { EmployeeContractsTab } from './EmployeeContractsTab';

vi.mock('@/api/hr');
vi.mock('@/api/employees');

let authState = { hasModuleAccess: true, hasRole: false, permissions: {} as Record<string, string> };
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    hasModuleAccess: () => authState.hasModuleAccess,
    hasRole: (...roles: string[]) => (authState.hasRole ? roles.includes('admin') : false),
    permissions: authState.permissions,
  }),
}));

const mockedHrApi = vi.mocked(hrApi);
const mockedEmployeesApi = vi.mocked(employeesApi);

function renderTab() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <EmployeeContractsTab />
    </QueryClientProvider>,
  );
}

const baseContract: hrApi.EmployeeContract = {
  id: 1,
  employee_id: 100,
  type: 'experiencia',
  start_date: '2026-01-01',
  period_1_end_date: '2026-02-15',
  period_2_end_date: null,
  effective_end_date: null,
  status: 'ativo',
  created_by: 1,
};

beforeEach(() => {
  vi.clearAllMocks();
  authState = { hasModuleAccess: true, hasRole: true, permissions: {} };

  mockedEmployeesApi.listEmployees.mockResolvedValue({
    success: true,
    data: [{ id: 100, user_id: null, department_id: 1, name: 'Maria Silva', email: null, position: null, hire_date: '2026-01-01', dismissal_date: null, status: 'active', shift: 'morning', work_regime: 'clt', work_hours_weekly: 44, notes: null }],
    pagination: { total: 1, page: 1, limit: 200, totalPages: 1 },
  });

  mockedHrApi.listEmployeeContracts.mockResolvedValue({
    success: true,
    data: [baseContract],
    pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
  });
});

describe('EmployeeContractsTab', () => {
  it('renderiza a listagem de contratos com nome do funcionário e status', async () => {
    renderTab();

    expect(await screen.findByRole('cell', { name: 'Maria Silva' })).toBeInTheDocument();
    expect(screen.getByText('Experiência')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Ativo' })).toBeInTheDocument();
  });

  it('mostra mensagem de erro quando a listagem falha', async () => {
    mockedHrApi.listEmployeeContracts.mockRejectedValueOnce(new Error('network error'));
    renderTab();

    expect(await screen.findByText('Não foi possível carregar os contratos. Tente novamente.')).toBeInTheDocument();
  });

  it('mostra mensagem de lista vazia quando não há contratos', async () => {
    mockedHrApi.listEmployeeContracts.mockResolvedValueOnce({
      success: true,
      data: [],
      pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
    });
    renderTab();

    expect(await screen.findByText('Nenhum contrato encontrado.')).toBeInTheDocument();
  });

  it('bloqueia a prorrogação sem data informada e mostra o erro de validação', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    await user.click(screen.getByRole('button', { name: /prorrogar/i }));
    await user.click(screen.getByRole('button', { name: 'Confirmar prorrogação' }));

    expect(await screen.findByText('Informe a data.')).toBeInTheDocument();
    expect(mockedHrApi.extendEmployeeContract).not.toHaveBeenCalled();
  });

  it('prorroga o contrato com a data informada e fecha o diálogo', async () => {
    const user = userEvent.setup();
    mockedHrApi.extendEmployeeContract.mockResolvedValue({ ...baseContract, status: 'prorrogado', period_2_end_date: '2026-03-15' });
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    await user.click(screen.getByRole('button', { name: /prorrogar/i }));
    await user.type(screen.getByLabelText('Fim do 2º período *'), '2026-03-15');
    await user.click(screen.getByRole('button', { name: 'Confirmar prorrogação' }));

    await waitFor(() => expect(mockedHrApi.extendEmployeeContract).toHaveBeenCalledWith(1, '2026-03-15'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('exibe o erro de negócio da API ao prorrogar sem fechar o diálogo', async () => {
    const user = userEvent.setup();
    mockedHrApi.extendEmployeeContract.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: 'Soma dos períodos excede 90 dias.' } },
    });
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    await user.click(screen.getByRole('button', { name: /prorrogar/i }));
    await user.type(screen.getByLabelText('Fim do 2º período *'), '2026-03-15');
    await user.click(screen.getByRole('button', { name: 'Confirmar prorrogação' }));

    expect(await screen.findByText('Soma dos períodos excede 90 dias.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('bloqueia a decisão "prorrogar" sem data informada', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    await user.click(screen.getByRole('button', { name: 'Decidir' }));
    await user.selectOptions(screen.getByLabelText('Decisão'), 'prorrogar');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('Informe a data de fim do 2º período.')).toBeInTheDocument();
    expect(mockedHrApi.decideEmployeeContract).not.toHaveBeenCalled();
  });

  it('efetiva o contrato via decisão e fecha o diálogo', async () => {
    const user = userEvent.setup();
    mockedHrApi.decideEmployeeContract.mockResolvedValue({ ...baseContract, status: 'efetivado' });
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    await user.click(screen.getByRole('button', { name: 'Decidir' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() =>
      expect(mockedHrApi.decideEmployeeContract).toHaveBeenCalledWith(1, {
        decision: 'efetivar',
        period_2_end_date: undefined,
        termination_reason: undefined,
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('exibe o erro de negócio da API ao decidir sem fechar o diálogo', async () => {
    const user = userEvent.setup();
    mockedHrApi.decideEmployeeContract.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: 'Contrato já decidido anteriormente.' } },
    });
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    await user.click(screen.getByRole('button', { name: 'Decidir' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('Contrato já decidido anteriormente.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('desabilita a confirmação de rescisão quando o usuário não tem nível de aprovação de RH', async () => {
    authState = { hasModuleAccess: true, hasRole: false, permissions: { rh: 'operate' } };
    const user = userEvent.setup();
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    await user.click(screen.getByRole('button', { name: 'Decidir' }));
    await user.selectOptions(screen.getByLabelText('Decisão'), 'rescindir');

    expect(screen.getByText(/Rescindir exige nível de aprovação de RH/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar rescisão' })).toBeDisabled();
  });

  it('permite confirmar a rescisão quando o usuário tem nível "approve"', async () => {
    authState = { hasModuleAccess: true, hasRole: false, permissions: { rh: 'approve' } };
    const user = userEvent.setup();
    mockedHrApi.decideEmployeeContract.mockResolvedValue({ termination_process_id: 42 });
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    await user.click(screen.getByRole('button', { name: 'Decidir' }));
    await user.selectOptions(screen.getByLabelText('Decisão'), 'rescindir');
    expect(screen.getByRole('button', { name: 'Confirmar rescisão' })).toBeEnabled();

    await user.type(screen.getByLabelText('Motivo (opcional)'), 'Não atendeu às expectativas.');
    await user.click(screen.getByRole('button', { name: 'Confirmar rescisão' }));

    await waitFor(() =>
      expect(mockedHrApi.decideEmployeeContract).toHaveBeenCalledWith(1, {
        decision: 'rescindir',
        period_2_end_date: undefined,
        termination_reason: 'Não atendeu às expectativas.',
      }),
    );
  });

  it('não oferece a opção "Prorrogar" na decisão quando o contrato já foi prorrogado uma vez (Art. 451 CLT)', async () => {
    mockedHrApi.listEmployeeContracts.mockResolvedValue({
      success: true,
      data: [{ ...baseContract, status: 'prorrogado', period_2_end_date: '2026-03-15' }],
      pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
    });
    const user = userEvent.setup();
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    // O botão de prorrogação rápida também não deve aparecer nesse caso.
    expect(screen.queryByRole('button', { name: /^prorrogar$/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Decidir' }));
    expect(screen.queryByRole('option', { name: 'Prorrogar' })).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Efetivar (contrato por prazo indeterminado)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Rescindir (término de experiência)' })).toBeInTheDocument();
  });

  it('esconde a coluna de ações e os botões de escrita para quem não tem acesso ao módulo rh', async () => {
    authState = { hasModuleAccess: false, hasRole: false, permissions: {} };
    renderTab();

    await screen.findByRole('cell', { name: 'Maria Silva' });
    expect(screen.queryByRole('button', { name: 'Decidir' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /prorrogar/i })).not.toBeInTheDocument();
  });
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as financialApi from '@/api/financial';
import { CostCentersTab } from './CostCentersTab';

let currentRoles: string[] = ['admin'];
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ hasRole: (...roles: string[]) => roles.some((role) => currentRoles.includes(role)) }),
}));

vi.mock('@/api/financial');

const mockedApi = vi.mocked(financialApi);

const ACTIVE_CC: financialApi.CostCenter = { id: 1, code: 'ADM', name: 'Administrativo', description: 'Setor administrativo', active: true };
const INACTIVE_CC: financialApi.CostCenter = { id: 2, code: 'LEGADO', name: 'Legado', description: null, active: false };

const REPORT: financialApi.CostCenterReport = {
  period: { from: '2026-08-01', to: '2026-08-25' },
  groups: [
    {
      cost_center_id: 1,
      code: 'ADM',
      name: 'Administrativo',
      receivable: { open: 100, realized: 200 },
      payable: { open: 50, realized: 20 },
    },
    {
      cost_center_id: null,
      code: null,
      name: 'Sem centro de custo',
      receivable: { open: 0, realized: 0 },
      payable: { open: 30, realized: 0 },
    },
  ],
  totals: {
    receivable: { open: 150, realized: 250 },
    payable: { open: 90, realized: 25 },
  },
};

function renderTab() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <CostCentersTab />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  currentRoles = ['admin'];

  mockedApi.listCostCenters.mockResolvedValue({
    success: true,
    data: [ACTIVE_CC, INACTIVE_CC],
    pagination: { total: 2, page: 1, limit: 100, totalPages: 1 },
  });
  mockedApi.getCostCenterReport.mockResolvedValue(REPORT);
  mockedApi.createCostCenter.mockResolvedValue({ id: 3, code: 'PROD', name: 'Produção', description: null, active: true });
  mockedApi.updateCostCenter.mockResolvedValue({ ...ACTIVE_CC, name: 'Administrativo Geral' });
});

describe('CostCentersTab', () => {
  it('renderiza a lista de centros de custo com situação ativo/inativo', async () => {
    renderTab();

    expect((await screen.findAllByText('ADM')).length).toBeGreaterThan(0);
    expect(screen.getByText('Ativo')).toBeInTheDocument();
    expect(screen.getByText('LEGADO')).toBeInTheDocument();
    expect(screen.getByText('Inativo')).toBeInTheDocument();
  });

  it('renderiza o relatório por centro de custo, incluindo o grupo "Sem centro de custo", e recarrega ao trocar o período', async () => {
    const user = userEvent.setup();
    renderTab();

    expect(await screen.findByText('Sem centro de custo')).toBeInTheDocument();
    expect(screen.getByText('R$ 150,00')).toBeInTheDocument(); // total a receber (aberto)
    expect(screen.getByText('R$ 90,00')).toBeInTheDocument(); // total a pagar (aberto)

    const fromInput = screen.getByLabelText('De');
    await user.clear(fromInput);
    await user.type(fromInput, '2026-07-01');

    await waitFor(() =>
      expect(mockedApi.getCostCenterReport).toHaveBeenLastCalledWith({ from: '2026-07-01', to: expect.any(String) }),
    );
  });

  it('exibe erro ao carregar a lista e o relatório', async () => {
    mockedApi.listCostCenters.mockRejectedValue(new Error('network'));
    mockedApi.getCostCenterReport.mockRejectedValue(new Error('network'));
    renderTab();

    expect(await screen.findByText('Não foi possível carregar os centros de custo. Tente novamente.')).toBeInTheDocument();
    expect(await screen.findByText('Não foi possível carregar o relatório. Tente novamente.')).toBeInTheDocument();
  });

  it('bloqueia a criação de centro de custo sem código/nome e mostra os erros de validação', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('LEGADO');
    await user.click(screen.getByRole('button', { name: /novo centro de custo/i }));
    await user.click(screen.getByRole('button', { name: 'Criar centro de custo' }));

    expect(await screen.findByText('Informe o código.')).toBeInTheDocument();
    expect(screen.getByText('Informe o nome.')).toBeInTheDocument();
    expect(mockedApi.createCostCenter).not.toHaveBeenCalled();
  });

  it('cria um novo centro de custo com código, nome e descrição informados', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('LEGADO');
    await user.click(screen.getByRole('button', { name: /novo centro de custo/i }));
    await user.type(screen.getByLabelText('Código *'), 'PROD');
    await user.type(screen.getByLabelText('Nome *'), 'Produção');
    await user.type(screen.getByLabelText('Descrição'), 'Setor de produção');
    await user.click(screen.getByRole('button', { name: 'Criar centro de custo' }));

    await waitFor(() => expect(mockedApi.createCostCenter).toHaveBeenCalledTimes(1));
    expect(mockedApi.createCostCenter).toHaveBeenCalledWith({
      code: 'PROD',
      name: 'Produção',
      description: 'Setor de produção',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('exibe o erro de negócio da API (ex.: código duplicado) sem fechar o diálogo de criação', async () => {
    const user = userEvent.setup();
    mockedApi.createCostCenter.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: { message: 'Já existe um centro de custo com este código.' } } },
    });
    renderTab();

    await screen.findByText('LEGADO');
    await user.click(screen.getByRole('button', { name: /novo centro de custo/i }));
    await user.type(screen.getByLabelText('Código *'), 'ADM');
    await user.type(screen.getByLabelText('Nome *'), 'Administrativo Duplicado');
    await user.click(screen.getByRole('button', { name: 'Criar centro de custo' }));

    expect(await screen.findByText('Já existe um centro de custo com este código.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('edita um centro de custo existente, pré-preenchendo o formulário e enviando as alterações (incluindo inativar)', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('LEGADO');
    await user.click(screen.getAllByRole('button', { name: 'Editar' })[0]);

    const codeInput = await screen.findByLabelText('Código *');
    expect(codeInput).toHaveValue('ADM');
    expect(screen.getByLabelText('Nome *')).toHaveValue('Administrativo');
    expect(screen.getByLabelText('Centro de custo ativo')).toBeChecked();

    await user.click(screen.getByLabelText('Centro de custo ativo'));
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() => expect(mockedApi.updateCostCenter).toHaveBeenCalledTimes(1));
    expect(mockedApi.updateCostCenter).toHaveBeenCalledWith(1, {
      code: 'ADM',
      name: 'Administrativo',
      description: 'Setor administrativo',
      active: false,
    });
  });

  it('restringe criação e edição para perfis sem escrita no financeiro', async () => {
    currentRoles = ['financial'];
    renderTab();

    await screen.findByText('LEGADO');
    expect(screen.queryByRole('button', { name: /novo centro de custo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(screen.queryByText('Ações')).not.toBeInTheDocument();
  });
});

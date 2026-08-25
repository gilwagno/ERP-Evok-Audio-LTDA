import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as employeesApi from '@/api/employees';
import * as departmentsApi from '@/api/departments';
import { EmployeesTab } from './EmployeesTab';

const mockHasRole = vi.fn((...roles: string[]) => roles.includes('admin'));

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ hasRole: mockHasRole }),
}));
vi.mock('@/api/employees');
vi.mock('@/api/departments');

const mockedEmployeesApi = vi.mocked(employeesApi);
const mockedDepartmentsApi = vi.mocked(departmentsApi);

function renderTab() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <EmployeesTab />
    </QueryClientProvider>,
  );
}

const DEPARTMENTS: departmentsApi.Department[] = [
  { id: 1, code: 'PRD', name: 'Produção', sigla: 'PRD', description: null, manager_id: null, active: true },
  { id: 2, code: 'FIN', name: 'Financeiro', sigla: 'FIN', description: null, manager_id: null, active: true },
];

const EMPLOYEES: employeesApi.Employee[] = [
  {
    id: 10,
    user_id: null,
    department_id: 1,
    name: 'Ana Souza',
    cpf: '12345678901',
    email: 'ana@evokaudio.com',
    position: 'Operadora',
    hire_date: '2024-01-10',
    dismissal_date: null,
    status: 'active',
    shift: 'morning',
    work_regime: 'clt',
    work_hours_weekly: 44,
    notes: null,
    department: { id: 1, name: 'Produção' },
  },
  {
    id: 11,
    user_id: null,
    department_id: 2,
    name: 'Bruno Lima',
    cpf: '98765432100',
    email: 'bruno@evokaudio.com',
    position: 'Analista',
    hire_date: '2023-05-01',
    dismissal_date: null,
    status: 'inactive',
    shift: 'commercial',
    work_regime: 'clt',
    work_hours_weekly: 44,
    notes: null,
    department: { id: 2, name: 'Financeiro' },
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockHasRole.mockImplementation((...roles: string[]) => roles.includes('admin'));
  mockedDepartmentsApi.listDepartments.mockResolvedValue(DEPARTMENTS);
  mockedEmployeesApi.listEmployees.mockResolvedValue({
    success: true,
    data: EMPLOYEES,
    pagination: { total: 2, page: 1, limit: 20, totalPages: 1 },
  });
});

describe('EmployeesTab', () => {
  it('renderiza a lista de funcionários com CPF formatado e situação', async () => {
    renderTab();

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument();
    expect(screen.getByText('123.456.789-01')).toBeInTheDocument();
    expect(screen.getByText('Bruno Lima')).toBeInTheDocument();
    const rows = screen.getAllByRole('row');
    const anaRow = rows.find((row) => row.textContent?.includes('Ana Souza'))!;
    const brunoRow = rows.find((row) => row.textContent?.includes('Bruno Lima'))!;
    expect(within(anaRow).getByText('Ativo')).toBeInTheDocument();
    expect(within(brunoRow).getByText('Inativo')).toBeInTheDocument();
  });

  it('mostra "•••" no lugar do CPF quando o backend omite o campo (BR-RH-020)', async () => {
    mockedEmployeesApi.listEmployees.mockResolvedValueOnce({
      success: true,
      data: [{ ...EMPLOYEES[0], cpf: undefined }],
      pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
    });

    renderTab();

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument();
    expect(screen.getByText('•••')).toBeInTheDocument();
  });

  it('esconde a coluna de ações e o botão "Novo funcionário" para quem não é admin', async () => {
    mockHasRole.mockReturnValue(false);
    renderTab();

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /novo funcionário/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
  });

  it('mostra erro de carregamento quando a listagem falha', async () => {
    mockedEmployeesApi.listEmployees.mockRejectedValueOnce(new Error('network down'));
    renderTab();

    expect(await screen.findByText(/Não foi possível carregar os funcionários/)).toBeInTheDocument();
  });

  it('mostra estado vazio quando não há funcionários', async () => {
    mockedEmployeesApi.listEmployees.mockResolvedValueOnce({
      success: true,
      data: [],
      pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
    });
    renderTab();

    expect(await screen.findByText('Nenhum funcionário encontrado.')).toBeInTheDocument();
  });

  it('pede confirmação e desliga o funcionário ativo ao clicar em "Desligar"', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    mockedEmployeesApi.deactivateEmployee.mockResolvedValue({ message: 'ok' });

    renderTab();

    await screen.findByText('Ana Souza');
    const rows = screen.getAllByRole('row');
    const anaRow = rows.find((row) => row.textContent?.includes('Ana Souza'))!;
    await user.click(within(anaRow).getByRole('button', { name: 'Desligar' }));

    expect(confirmSpy).toHaveBeenCalledWith('Desligar o funcionário "Ana Souza"?');
    await waitFor(() => expect(mockedEmployeesApi.deactivateEmployee).toHaveBeenCalled());
    expect(mockedEmployeesApi.deactivateEmployee.mock.calls[0][0]).toBe(10);
    confirmSpy.mockRestore();
  });

  it('não desliga quando o usuário cancela a confirmação', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

    renderTab();

    await screen.findByText('Ana Souza');
    const rows = screen.getAllByRole('row');
    const anaRow = rows.find((row) => row.textContent?.includes('Ana Souza'))!;
    await user.click(within(anaRow).getByRole('button', { name: 'Desligar' }));

    expect(confirmSpy).toHaveBeenCalled();
    expect(mockedEmployeesApi.deactivateEmployee).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it('não permite desligar quem já está inativo (sem botão "Desligar" na linha)', async () => {
    renderTab();

    await screen.findByText('Bruno Lima');
    const rows = screen.getAllByRole('row');
    const brunoRow = rows.find((row) => row.textContent?.includes('Bruno Lima'))!;
    expect(within(brunoRow).queryByRole('button', { name: 'Desligar' })).not.toBeInTheDocument();
  });

  it('bloqueia a criação sem nome/CPF/departamento e mostra os erros de validação', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: /novo funcionário/i }));
    await user.click(screen.getByRole('button', { name: 'Criar funcionário' }));

    expect(await screen.findByText('Informe o nome.')).toBeInTheDocument();
    expect(screen.getByText('Informe o CPF.')).toBeInTheDocument();
    expect(screen.getByText('Selecione um departamento.')).toBeInTheDocument();
    expect(mockedEmployeesApi.createEmployee).not.toHaveBeenCalled();
  });

  it('rejeita CPF com menos de 11 dígitos', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: /novo funcionário/i }));
    await user.type(screen.getByLabelText('Nome completo *'), 'Carlos Souza');
    await user.type(screen.getByLabelText('CPF *'), '123');
    await user.selectOptions(screen.getByLabelText('Departamento *'), '1');
    await user.click(screen.getByRole('button', { name: 'Criar funcionário' }));

    expect(await screen.findByText('CPF deve ter 11 dígitos.')).toBeInTheDocument();
    expect(mockedEmployeesApi.createEmployee).not.toHaveBeenCalled();
  });

  it('cria um funcionário novo com os dados obrigatórios preenchidos', async () => {
    const user = userEvent.setup();
    mockedEmployeesApi.createEmployee.mockResolvedValue({ ...EMPLOYEES[0], id: 99, name: 'Carlos Souza' });

    renderTab();

    await user.click(await screen.findByRole('button', { name: /novo funcionário/i }));
    await user.type(screen.getByLabelText('Nome completo *'), 'Carlos Souza');
    await user.type(screen.getByLabelText('CPF *'), '123.456.789-01');
    await user.selectOptions(screen.getByLabelText('Departamento *'), '1');
    await user.click(screen.getByRole('button', { name: 'Criar funcionário' }));

    await waitFor(() => expect(mockedEmployeesApi.createEmployee).toHaveBeenCalled());
    const payload = mockedEmployeesApi.createEmployee.mock.calls[0][0];
    expect(payload.name).toBe('Carlos Souza');
    expect(payload.cpf).toBe('12345678901');
    expect(payload.department_id).toBe(1);
    expect(payload.salary_type).toBe('mensal');
    expect(payload.shift).toBe('commercial');
    expect(payload.work_regime).toBe('clt');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it(
    'não envia salário 0 quando o campo é deixado em branco (bug real: z.coerce.number().optional() '
    + 'convertia string vazia em 0 em vez de "não informado")',
    async () => {
      const user = userEvent.setup();
      mockedEmployeesApi.createEmployee.mockResolvedValue({ ...EMPLOYEES[0], id: 99, name: 'Diana Alves' });

      renderTab();

      await user.click(await screen.findByRole('button', { name: /novo funcionário/i }));
      await user.type(screen.getByLabelText('Nome completo *'), 'Diana Alves');
      await user.type(screen.getByLabelText('CPF *'), '11122233344');
      await user.selectOptions(screen.getByLabelText('Departamento *'), '2');
      // Campo "Salário (R$)" propositalmente deixado em branco.
      await user.click(screen.getByRole('button', { name: 'Criar funcionário' }));

      await waitFor(() => expect(mockedEmployeesApi.createEmployee).toHaveBeenCalled());
      const payload = mockedEmployeesApi.createEmployee.mock.calls[0][0];
      expect(payload.salary).toBeUndefined();
    },
  );

  it('exibe o erro de negócio da API (CPF já cadastrado) sem fechar o diálogo', async () => {
    const user = userEvent.setup();
    mockedEmployeesApi.createEmployee.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: 'CPF já cadastrado para outro funcionário.' } },
    });

    renderTab();

    await user.click(await screen.findByRole('button', { name: /novo funcionário/i }));
    await user.type(screen.getByLabelText('Nome completo *'), 'Elisa Prado');
    await user.type(screen.getByLabelText('CPF *'), '55566677788');
    await user.selectOptions(screen.getByLabelText('Departamento *'), '1');
    await user.click(screen.getByRole('button', { name: 'Criar funcionário' }));

    expect(await screen.findByText('CPF já cadastrado para outro funcionário.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('abre o formulário de edição pré-preenchido e salva alterações via updateEmployee', async () => {
    const user = userEvent.setup();
    mockedEmployeesApi.updateEmployee.mockResolvedValue({ ...EMPLOYEES[0], position: 'Supervisora' });

    renderTab();

    await user.click(await screen.findByText('Ana Souza'));
    const rows = screen.getAllByRole('row');
    const anaRow = rows.find((row) => row.textContent?.includes('Ana Souza'))!;
    await user.click(within(anaRow).getByRole('button', { name: 'Editar' }));

    const nameInput = await screen.findByLabelText('Nome completo *') as HTMLInputElement;
    expect(nameInput.value).toBe('Ana Souza');
    const positionInput = screen.getByLabelText('Cargo') as HTMLInputElement;
    await user.clear(positionInput);
    await user.type(positionInput, 'Supervisora');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() => expect(mockedEmployeesApi.updateEmployee).toHaveBeenCalledWith(10, expect.objectContaining({
      position: 'Supervisora',
    })));
  });

  it('filtra por busca, situação e departamento reiniciando a página', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('Ana Souza');
    await user.type(screen.getByLabelText('Buscar'), 'Ana');
    await waitFor(() => expect(mockedEmployeesApi.listEmployees).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'Ana', page: 1 }),
    ));

    await user.selectOptions(screen.getByLabelText('Situação'), 'active');
    await waitFor(() => expect(mockedEmployeesApi.listEmployees).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'active' }),
    ));

    await user.selectOptions(screen.getByLabelText('Departamento'), '2');
    await waitFor(() => expect(mockedEmployeesApi.listEmployees).toHaveBeenLastCalledWith(
      expect.objectContaining({ department_id: 2 }),
    ));
  });
});

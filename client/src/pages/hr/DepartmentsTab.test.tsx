import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as departmentsApi from '@/api/departments';
import { DepartmentsTab } from './DepartmentsTab';

vi.mock('@/api/departments');

let currentRole = 'admin';
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ hasRole: (...roles: string[]) => roles.includes(currentRole) }),
}));

const mockedDepartmentsApi = vi.mocked(departmentsApi);

function renderTab() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <DepartmentsTab />
    </QueryClientProvider>,
  );
}

const departments: departmentsApi.Department[] = [
  { id: 1, code: '010', sigla: 'RH', name: 'Recursos Humanos', description: 'Gestão de pessoas', manager_id: null, active: true },
  { id: 2, code: '020', sigla: 'FIN', name: 'Financeiro', description: null, manager_id: null, active: false },
];

beforeEach(() => {
  vi.clearAllMocks();
  currentRole = 'admin';
  mockedDepartmentsApi.listDepartments.mockResolvedValue(departments);
});

describe('DepartmentsTab', () => {
  it('renderiza a lista de departamentos com situação ativo/inativo', async () => {
    renderTab();

    expect(await screen.findByText('Recursos Humanos')).toBeInTheDocument();
    expect(screen.getByText('Financeiro')).toBeInTheDocument();
    expect(screen.getByText('Ativo')).toBeInTheDocument();
    expect(screen.getByText('Inativo')).toBeInTheDocument();
  });

  it('mostra mensagem de erro quando a listagem falha', async () => {
    mockedDepartmentsApi.listDepartments.mockRejectedValueOnce(new Error('network error'));
    renderTab();

    expect(await screen.findByText('Não foi possível carregar os departamentos. Tente novamente.')).toBeInTheDocument();
  });

  it('mostra mensagem de lista vazia quando não há departamentos', async () => {
    mockedDepartmentsApi.listDepartments.mockResolvedValueOnce([]);
    renderTab();

    expect(await screen.findByText('Nenhum departamento cadastrado.')).toBeInTheDocument();
  });

  it('esconde o botão de criar e a coluna de ações para quem não é admin', async () => {
    currentRole = 'operator';
    renderTab();

    await screen.findByText('Recursos Humanos');
    expect(screen.queryByRole('button', { name: /novo departamento/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
  });

  it('bloqueia a criação com campos obrigatórios vazios e mostra os erros de validação', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(screen.getByRole('button', { name: /novo departamento/i }));
    await user.click(screen.getByRole('button', { name: 'Criar departamento' }));

    expect(await screen.findByText('Informe o código.')).toBeInTheDocument();
    expect(screen.getByText('Informe a sigla.')).toBeInTheDocument();
    expect(screen.getByText('Informe o nome.')).toBeInTheDocument();
    expect(mockedDepartmentsApi.createDepartment).not.toHaveBeenCalled();
  });

  it('cria um departamento novo com os dados informados e fecha o diálogo', async () => {
    const user = userEvent.setup();
    mockedDepartmentsApi.createDepartment.mockResolvedValue({
      id: 3,
      code: '030',
      sigla: 'TI',
      name: 'Tecnologia',
      description: null,
      manager_id: null,
      active: true,
    });
    renderTab();

    await user.click(screen.getByRole('button', { name: /novo departamento/i }));
    await user.type(screen.getByLabelText('Código *'), '030');
    await user.type(screen.getByLabelText('Sigla *'), 'TI');
    await user.type(screen.getByLabelText('Nome *'), 'Tecnologia');
    await user.click(screen.getByRole('button', { name: 'Criar departamento' }));

    await waitFor(() => expect(mockedDepartmentsApi.createDepartment).toHaveBeenCalledWith({
      code: '030',
      sigla: 'TI',
      name: 'Tecnologia',
      description: null,
    }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('exibe o erro de negócio da API (ex.: código duplicado) sem fechar o diálogo de criação', async () => {
    const user = userEvent.setup();
    mockedDepartmentsApi.createDepartment.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: 'Código já cadastrado para outro departamento.' } },
    });
    renderTab();

    await user.click(screen.getByRole('button', { name: /novo departamento/i }));
    await user.type(screen.getByLabelText('Código *'), '010');
    await user.type(screen.getByLabelText('Sigla *'), 'RH');
    await user.type(screen.getByLabelText('Nome *'), 'Recursos Humanos');
    await user.click(screen.getByRole('button', { name: 'Criar departamento' }));

    expect(await screen.findByText('Código já cadastrado para outro departamento.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('edita um departamento existente pré-preenchendo o formulário e salva as alterações', async () => {
    const user = userEvent.setup();
    mockedDepartmentsApi.updateDepartment.mockResolvedValue({ ...departments[0], name: 'RH Corporativo' });
    renderTab();

    await screen.findByText('Recursos Humanos');
    await user.click(screen.getAllByRole('button', { name: 'Editar' })[0]);

    const nameInput = screen.getByLabelText('Nome *') as HTMLInputElement;
    expect(nameInput.value).toBe('Recursos Humanos');

    await user.clear(nameInput);
    await user.type(nameInput, 'RH Corporativo');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() =>
      expect(mockedDepartmentsApi.updateDepartment).toHaveBeenCalledWith(1, {
        code: '010',
        sigla: 'RH',
        name: 'RH Corporativo',
        description: 'Gestão de pessoas',
        active: true,
      }),
    );
  });

  it('exibe o erro de negócio da API ao editar sem fechar o diálogo', async () => {
    const user = userEvent.setup();
    mockedDepartmentsApi.updateDepartment.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: 'Nome já cadastrado para outro departamento.' } },
    });
    renderTab();

    await screen.findByText('Recursos Humanos');
    await user.click(screen.getAllByRole('button', { name: 'Editar' })[0]);
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(await screen.findByText('Nome já cadastrado para outro departamento.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

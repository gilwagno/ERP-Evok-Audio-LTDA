import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import HrPage from './HrPage';

vi.mock('./DepartmentsTab', () => ({ DepartmentsTab: () => <div data-testid="tab-departments">Departamentos-conteudo</div> }));
vi.mock('./EmployeesTab', () => ({ EmployeesTab: () => <div data-testid="tab-employees">Funcionarios-conteudo</div> }));
vi.mock('./AdmissionTab', () => ({ AdmissionTab: () => <div data-testid="tab-admission">Admissao-conteudo</div> }));
vi.mock('./EmployeeContractsTab', () => ({ EmployeeContractsTab: () => <div data-testid="tab-contracts">Contratos-conteudo</div> }));
vi.mock('./TerminationTab', () => ({ TerminationTab: () => <div data-testid="tab-termination">Demissao-conteudo</div> }));
vi.mock('./VacationTab', () => ({ VacationTab: () => <div data-testid="tab-vacation">Ferias-conteudo</div> }));
vi.mock('./AbsencesTab', () => ({ AbsencesTab: () => <div data-testid="tab-absences">Afastamentos-conteudo</div> }));
vi.mock('./BenefitsTab', () => ({ BenefitsTab: () => <div data-testid="tab-benefits">Beneficios-conteudo</div> }));
vi.mock('./TrainingsTab', () => ({ TrainingsTab: () => <div data-testid="tab-trainings">Treinamentos-conteudo</div> }));
vi.mock('./AttendanceTab', () => ({ AttendanceTab: () => <div data-testid="tab-attendance">Frequencia-conteudo</div> }));

describe('HrPage', () => {
  it('renderiza o cabeçalho e a aba Funcionários como padrão', () => {
    render(<HrPage />);

    expect(screen.getByText('Recursos Humanos')).toBeInTheDocument();
    expect(screen.getByTestId('tab-employees')).toBeInTheDocument();
    expect(screen.queryByTestId('tab-departments')).not.toBeInTheDocument();
  });

  it('troca para a aba Departamentos ao clicar e some o conteúdo de Funcionários', async () => {
    const user = userEvent.setup();
    render(<HrPage />);

    await user.click(screen.getByRole('button', { name: 'Departamentos' }));

    expect(screen.getByTestId('tab-departments')).toBeInTheDocument();
    expect(screen.queryByTestId('tab-employees')).not.toBeInTheDocument();
  });

  it('troca para a aba Contratos ao clicar', async () => {
    const user = userEvent.setup();
    render(<HrPage />);

    await user.click(screen.getByRole('button', { name: 'Contratos' }));

    expect(screen.getByTestId('tab-contracts')).toBeInTheDocument();
    expect(screen.queryByTestId('tab-employees')).not.toBeInTheDocument();
  });

  it('navega por todas as abas restantes sem quebrar (admissão, demissão, férias, afastamentos, benefícios, treinamentos, frequência)', async () => {
    const user = userEvent.setup();
    render(<HrPage />);

    const tabs: Array<[string, string]> = [
      ['Admissão', 'tab-admission'],
      ['Demissão', 'tab-termination'],
      ['Férias', 'tab-vacation'],
      ['Afastamentos', 'tab-absences'],
      ['Benefícios', 'tab-benefits'],
      ['Treinamentos', 'tab-trainings'],
      ['Frequência', 'tab-attendance'],
    ];

    for (const [label, testId] of tabs) {
      await user.click(screen.getByRole('button', { name: label }));
      expect(screen.getByTestId(testId)).toBeInTheDocument();
    }
  });
});

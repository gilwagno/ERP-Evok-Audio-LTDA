import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as hrApi from '@/api/hr';
import { AttendanceTab } from './AttendanceTab';

const mockHasModuleAccess = vi.fn((..._modules: string[]) => true);

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ hasModuleAccess: mockHasModuleAccess }),
}));
vi.mock('@/api/hr');

const mockedHrApi = vi.mocked(hrApi);

function renderTab() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AttendanceTab />
    </QueryClientProvider>,
  );
}

const BATCHES: hrApi.TimeImportBatch[] = [
  {
    id: 1,
    filename: 'aej-2026-07.txt',
    competencia_inicio: '2026-07-01',
    competencia_fim: '2026-07-31',
    imported_by: 5,
    imported_at: '2026-08-01T10:00:00Z',
    status: 'validated',
    total_lines: 100,
    matched_count: 90,
    unmatched_count: 8,
    rejected_count: 2,
    unknown_record_types: null,
    rejected_lines: null,
    rejection_reason: null,
    confirmed_by: null,
    confirmed_at: null,
    importedBy: { id: 5, name: 'Carla RH' },
  },
  {
    id: 2,
    filename: 'aej-2026-06.txt',
    competencia_inicio: '2026-06-01',
    competencia_fim: '2026-06-30',
    imported_by: 5,
    imported_at: '2026-07-01T10:00:00Z',
    status: 'confirmed',
    total_lines: 100,
    matched_count: 100,
    unmatched_count: 0,
    rejected_count: 0,
    unknown_record_types: null,
    rejected_lines: null,
    rejection_reason: null,
    confirmed_by: 5,
    confirmed_at: '2026-07-02T10:00:00Z',
    importedBy: { id: 5, name: 'Carla RH' },
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockHasModuleAccess.mockReturnValue(true);
  mockedHrApi.listTimeImportBatches.mockResolvedValue({
    success: true,
    data: BATCHES,
    pagination: { total: 2, page: 1, limit: 20, totalPages: 1 },
  });
});

describe('AttendanceTab', () => {
  it('renderiza os lotes de ponto com status e contagem casados/não-casados/rejeitados', async () => {
    renderTab();

    expect(await screen.findByText('aej-2026-07.txt')).toBeInTheDocument();
    const rows = screen.getAllByRole('row');
    const validatedRow = rows.find((row) => row.textContent?.includes('aej-2026-07.txt'))!;
    const confirmedRow = rows.find((row) => row.textContent?.includes('aej-2026-06.txt'))!;
    expect(within(validatedRow).getByText('Aguardando confirmação')).toBeInTheDocument();
    expect(within(confirmedRow).getByText('Confirmado')).toBeInTheDocument();
    expect(screen.getByText('90 / 8 / 2')).toBeInTheDocument();
    expect(screen.getAllByText('Carla RH').length).toBeGreaterThan(0);
  });

  it('esconde a coluna de ações e o botão "Importar AEJ" sem acesso de escrita ao módulo RH', async () => {
    mockHasModuleAccess.mockReturnValue(false);
    renderTab();

    expect(await screen.findByText('aej-2026-07.txt')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /importar aej/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
  });

  it('mostra erro de carregamento quando a listagem falha', async () => {
    mockedHrApi.listTimeImportBatches.mockRejectedValueOnce(new Error('network down'));
    renderTab();

    expect(await screen.findByText(/Não foi possível carregar os lotes de ponto/)).toBeInTheDocument();
  });

  it('mostra estado vazio quando não há lotes importados', async () => {
    mockedHrApi.listTimeImportBatches.mockResolvedValueOnce({
      success: true,
      data: [],
      pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
    });
    renderTab();

    expect(await screen.findByText('Nenhum lote de ponto importado.')).toBeInTheDocument();
  });

  it('só mostra o botão "Confirmar" para lotes com status "validated"', async () => {
    renderTab();

    await screen.findByText('aej-2026-07.txt');
    const rows = screen.getAllByRole('row');
    const validatedRow = rows.find((row) => row.textContent?.includes('aej-2026-07.txt'))!;
    const confirmedRow = rows.find((row) => row.textContent?.includes('aej-2026-06.txt'))!;

    expect(within(validatedRow).getByRole('button', { name: /confirmar/i })).toBeInTheDocument();
    expect(within(confirmedRow).queryByRole('button', { name: /confirmar/i })).not.toBeInTheDocument();
  });

  it('confirma um lote validado (operação crítica) invalidando a listagem', async () => {
    const user = userEvent.setup();
    mockedHrApi.confirmTimeImportBatch.mockResolvedValue({ ...BATCHES[0], status: 'confirmed' });

    renderTab();

    await screen.findByText('aej-2026-07.txt');
    const rows = screen.getAllByRole('row');
    const validatedRow = rows.find((row) => row.textContent?.includes('aej-2026-07.txt'))!;
    await user.click(within(validatedRow).getByRole('button', { name: /confirmar/i }));

    await waitFor(() => expect(mockedHrApi.confirmTimeImportBatch).toHaveBeenCalled());
    expect(mockedHrApi.confirmTimeImportBatch.mock.calls[0][0]).toBe(1);
    await waitFor(() => expect(mockedHrApi.listTimeImportBatches).toHaveBeenCalledTimes(2));
  });

  it('mostra o erro didático quando a confirmação do lote falha', async () => {
    const user = userEvent.setup();
    mockedHrApi.confirmTimeImportBatch.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: 'Lote já confirmado por outro usuário.' } },
    });

    renderTab();

    await screen.findByText('aej-2026-07.txt');
    const rows = screen.getAllByRole('row');
    const validatedRow = rows.find((row) => row.textContent?.includes('aej-2026-07.txt'))!;
    await user.click(within(validatedRow).getByRole('button', { name: /confirmar/i }));

    expect(await screen.findByText('Lote já confirmado por outro usuário.')).toBeInTheDocument();
  });

  it('bloqueia a importação sem competência informada e sem arquivo selecionado', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: /importar aej/i }));
    await user.click(screen.getByRole('button', { name: 'Importar' }));

    // FileUploadDialog valida a ausência de arquivo antes mesmo de chamar
    // o onSubmit do AttendanceTab (fileRequired=true).
    expect(await screen.findByText('Selecione um arquivo (PDF ou imagem).')).toBeInTheDocument();
    expect(mockedHrApi.createTimeImportBatch).not.toHaveBeenCalled();
  });

  it('bloqueia a importação com arquivo selecionado mas sem competência de início/fim', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: /importar aej/i }));
    const fileInput = document.querySelector('#hr-file-upload') as HTMLInputElement;
    const file = new File(['conteudo'], 'aej.txt', { type: 'text/plain' });
    await user.upload(fileInput, file);
    await user.click(screen.getByRole('button', { name: 'Importar' }));

    expect(await screen.findByText('Início e fim da competência são obrigatórios.')).toBeInTheDocument();
    expect(mockedHrApi.createTimeImportBatch).not.toHaveBeenCalled();
  });

  it('importa o AEJ (operação crítica) e mostra o resumo de linhas casadas/não-casadas/rejeitadas', async () => {
    const user = userEvent.setup();
    mockedHrApi.createTimeImportBatch.mockResolvedValue({
      batch: { ...BATCHES[0], status: 'validated' },
      matched_count: 90,
      unmatched_count: 8,
      rejected_count: 2,
      unmatched: [],
      rejected_lines: [],
      unknown_record_types: {},
    });

    renderTab();

    await user.click(await screen.findByRole('button', { name: /importar aej/i }));
    await user.type(screen.getByLabelText('Competência (início) *'), '2026-07-01');
    await user.type(screen.getByLabelText('Competência (fim) *'), '2026-07-31');
    const fileInput = document.querySelector('#hr-file-upload') as HTMLInputElement;
    const file = new File(['conteudo'], 'aej.txt', { type: 'text/plain' });
    await user.upload(fileInput, file);
    await user.click(screen.getByRole('button', { name: 'Importar' }));

    await waitFor(() => expect(mockedHrApi.createTimeImportBatch).toHaveBeenCalled());
    const call = mockedHrApi.createTimeImportBatch.mock.calls[0][0];
    expect(call.competencia_inicio).toBe('2026-07-01');
    expect(call.competencia_fim).toBe('2026-07-31');
    expect(call.file).toBe(file);
    expect(await screen.findByText(/90 linha\(s\) casada\(s\) por CPF, 8 não-casada\(s\)/)).toBeInTheDocument();
  });

  it('mostra o motivo de rejeição quando o lote importado é rejeitado por erro estrutural', async () => {
    const user = userEvent.setup();
    mockedHrApi.createTimeImportBatch.mockResolvedValue({
      batch: { ...BATCHES[0], status: 'rejected', rejection_reason: 'Arquivo sem nenhum registro de jornada reconhecido.' },
      matched_count: 0,
      unmatched_count: 0,
      rejected_count: 0,
      unmatched: [],
      rejected_lines: [],
      unknown_record_types: {},
    });

    renderTab();

    await user.click(await screen.findByRole('button', { name: /importar aej/i }));
    await user.type(screen.getByLabelText('Competência (início) *'), '2026-07-01');
    await user.type(screen.getByLabelText('Competência (fim) *'), '2026-07-31');
    const fileInput = document.querySelector('#hr-file-upload') as HTMLInputElement;
    await user.upload(fileInput, new File(['x'], 'aej.txt', { type: 'text/plain' }));
    await user.click(screen.getByRole('button', { name: 'Importar' }));

    expect(await screen.findByText(/Lote rejeitado: Arquivo sem nenhum registro de jornada reconhecido\./)).toBeInTheDocument();
  });

  it('mostra o erro didático da API quando a importação falha', async () => {
    const user = userEvent.setup();
    mockedHrApi.createTimeImportBatch.mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: 'Arquivo excede o tamanho máximo permitido.' } },
    });

    renderTab();

    await user.click(await screen.findByRole('button', { name: /importar aej/i }));
    await user.type(screen.getByLabelText('Competência (início) *'), '2026-07-01');
    await user.type(screen.getByLabelText('Competência (fim) *'), '2026-07-31');
    const fileInput = document.querySelector('#hr-file-upload') as HTMLInputElement;
    await user.upload(fileInput, new File(['x'], 'aej.txt', { type: 'text/plain' }));
    await user.click(screen.getByRole('button', { name: 'Importar' }));

    expect(await screen.findByText('Arquivo excede o tamanho máximo permitido.')).toBeInTheDocument();
  });

  it('abre o detalhe do lote e mostra linhas não-casadas, rejeitadas e importadas', async () => {
    const user = userEvent.setup();
    mockedHrApi.getTimeImportBatch.mockResolvedValue({
      batch: {
        ...BATCHES[0],
        rejected_lines: [{ line: 12, raw: 'xxx', reason: 'Data inválida' }],
        items: [
          {
            id: 100,
            batch_id: 1,
            employee_id: 20,
            original_registration: null,
            cpf: null,
            work_date: '2026-07-05',
            hours_worked: '8.00',
            overtime_50: '0.00',
            overtime_100: '0.00',
            night_hours: '0.00',
            absence: true,
            absence_justified: false,
            absence_reason: null,
            employee: { id: 20, name: 'Fabio Nunes', cpf: '11122233344' },
          },
        ],
      },
      unmatched: [{
        id: 200,
        batch_id: 1,
        employee_id: null,
        original_registration: '9999',
        cpf: '00000000000',
        work_date: '2026-07-06',
        hours_worked: '0',
        overtime_50: '0',
        overtime_100: '0',
        night_hours: '0',
        absence: false,
        absence_justified: false,
        absence_reason: null,
      }],
    });

    renderTab();

    await screen.findByText('aej-2026-07.txt');
    const rows = screen.getAllByRole('row');
    const validatedRow = rows.find((row) => row.textContent?.includes('aej-2026-07.txt'))!;
    await user.click(within(validatedRow).getByRole('button', { name: /detalhe/i }));

    expect(await screen.findByText(/1 linha\(s\) não-casada\(s\)/)).toBeInTheDocument();
    expect(screen.getByText('9999')).toBeInTheDocument();
    expect(screen.getByText(/1 linha\(s\) rejeitada\(s\)/)).toBeInTheDocument();
    expect(screen.getByText(/Linha 12: Data inválida/)).toBeInTheDocument();
    expect(screen.getByText('Fabio Nunes')).toBeInTheDocument();
    expect(screen.getByText('Não abonada')).toBeInTheDocument();
  });

  it('abre o resumo mensal de frequência e exibe totais por funcionário', async () => {
    const user = userEvent.setup();
    mockedHrApi.getMonthlyAttendanceSummary.mockResolvedValue([
      {
        employee_id: 20,
        employee_name: 'Fabio Nunes',
        hours_worked: 176,
        overtime_50: 4,
        overtime_100: 0,
        night_hours: 0,
        absences_from_import: 1,
        absences_justified: 1,
        absence_days_from_hr_absences: 0,
      },
    ]);

    renderTab();

    await user.click(await screen.findByRole('button', { name: /resumo mensal/i }));

    expect(await screen.findByText('Fabio Nunes')).toBeInTheDocument();
    expect(screen.getByText('176h')).toBeInTheDocument();
    expect(screen.getByText('1 (1 abonada)')).toBeInTheDocument();
    await waitFor(() => expect(mockedHrApi.getMonthlyAttendanceSummary).toHaveBeenCalled());
  });

  it('mostra erro no resumo mensal quando a consulta falha', async () => {
    const user = userEvent.setup();
    mockedHrApi.getMonthlyAttendanceSummary.mockRejectedValue(new Error('falhou'));

    renderTab();

    await user.click(await screen.findByRole('button', { name: /resumo mensal/i }));

    expect(await screen.findByText('Não foi possível carregar o resumo mensal.')).toBeInTheDocument();
  });

  it('mostra estado vazio no resumo mensal quando não há lotes confirmados na competência', async () => {
    const user = userEvent.setup();
    mockedHrApi.getMonthlyAttendanceSummary.mockResolvedValue([]);

    renderTab();

    await user.click(await screen.findByRole('button', { name: /resumo mensal/i }));

    expect(await screen.findByText('Nenhum lote confirmado nesta competência.')).toBeInTheDocument();
  });

  it('recarrega ao trocar o filtro de status e o de competência, reiniciando a página', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('aej-2026-07.txt');
    await user.selectOptions(screen.getByLabelText('Status'), 'confirmed');
    await waitFor(() => expect(mockedHrApi.listTimeImportBatches).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'confirmed', page: 1 }),
    ));

    fireEvent.change(screen.getByLabelText('Competência'), { target: { value: '2026-07' } });
    await waitFor(() => expect(mockedHrApi.listTimeImportBatches).toHaveBeenLastCalledWith(
      expect.objectContaining({ competencia: '2026-07', page: 1 }),
    ));
  });

  it('fecha o diálogo de importação ao pressionar Escape, sem chamar a API', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: /importar aej/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockedHrApi.createTimeImportBatch).not.toHaveBeenCalled();
  });

  it('fecha o diálogo de detalhe do lote ao pressionar Escape', async () => {
    const user = userEvent.setup();
    mockedHrApi.getTimeImportBatch.mockResolvedValue({
      batch: { ...BATCHES[0], items: [] },
      unmatched: [],
    });

    renderTab();

    await screen.findByText('aej-2026-07.txt');
    const rows = screen.getAllByRole('row');
    const validatedRow = rows.find((row) => row.textContent?.includes('aej-2026-07.txt'))!;
    await user.click(within(validatedRow).getByRole('button', { name: /detalhe/i }));
    expect(await screen.findByText('Detalhe do lote de ponto')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByText('Detalhe do lote de ponto')).not.toBeInTheDocument());
  });

  it('fecha o diálogo de resumo mensal ao pressionar Escape e permite trocar a competência', async () => {
    const user = userEvent.setup();
    mockedHrApi.getMonthlyAttendanceSummary.mockResolvedValue([]);

    renderTab();

    await user.click(await screen.findByRole('button', { name: /resumo mensal/i }));
    expect(await screen.findByText('Resumo mensal de frequência')).toBeInTheDocument();

    const dialogCompetenciaInput = within(screen.getByRole('dialog')).getByLabelText('Competência');
    fireEvent.change(dialogCompetenciaInput, { target: { value: '2026-06' } });
    await waitFor(() => expect(mockedHrApi.getMonthlyAttendanceSummary).toHaveBeenLastCalledWith({ competencia: '2026-06' }));

    // `<input type="month">` só dispara onChange com valor válido ou vazio
    // — o guard de setCompetenciaSafe ignora o valor vazio (nunca limpa a competência já selecionada).
    fireEvent.change(dialogCompetenciaInput, { target: { value: '' } });
    expect(mockedHrApi.getMonthlyAttendanceSummary).not.toHaveBeenLastCalledWith({ competencia: '' });

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByText('Resumo mensal de frequência')).not.toBeInTheDocument());
  });
});

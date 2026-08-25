import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as workCentersApi from '@/api/workCenters';
import WorkCentersPage from './WorkCentersPage';

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    hasRole: (...roles: string[]) => roles.includes('admin'),
  }),
}));

vi.mock('@/api/workCenters');

const mockedWorkCentersApi = vi.mocked(workCentersApi);

const WORK_CENTER: workCentersApi.WorkCenter = {
  id: 7,
  code: 'BOB-01',
  name: 'Bobinadeira',
  description: 'Bobinagem voice coil',
  machines_count: 2,
  capacity_hours_per_day: '8.00',
  efficiency_factor: '0.8500',
  cost_per_hour: '75.50',
  active: true,
  shifts: [],
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <WorkCentersPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedWorkCentersApi.getWorkCenterLoad.mockResolvedValue({
    horizon_days: 7,
    centers: [],
  });
  mockedWorkCentersApi.listWorkCenters.mockResolvedValue({
    success: true,
    data: [WORK_CENTER],
    pagination: { total: 1, page: 1, limit: 100, totalPages: 1 },
  });
  mockedWorkCentersApi.createWorkCenter.mockResolvedValue({ ...WORK_CENTER, id: 8, code: 'COL-01' });
  mockedWorkCentersApi.updateWorkCenter.mockResolvedValue({ ...WORK_CENTER, cost_per_hour: '88.25' });
  mockedWorkCentersApi.replaceWorkCenterShifts.mockResolvedValue(WORK_CENTER);
});

describe('WorkCentersPage', () => {
  it('exibe custo/hora formatado e envia o campo ao criar centro de trabalho', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('BOB-01')).toBeInTheDocument();
    expect(screen.getByText('R$ 75,50/h')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /novo centro de trabalho/i }));
    await user.type(screen.getByLabelText('Código'), 'col-01');
    await user.type(screen.getByLabelText('Nome'), 'Colagem');
    await user.clear(screen.getByLabelText('Máquinas'));
    await user.type(screen.getByLabelText('Máquinas'), '1');
    await user.clear(screen.getByLabelText('Capacidade (h/dia)'));
    await user.type(screen.getByLabelText('Capacidade (h/dia)'), '8');
    await user.clear(screen.getByLabelText('Eficiência (0–1)'));
    await user.type(screen.getByLabelText('Eficiência (0–1)'), '0.9');
    await user.clear(screen.getByLabelText('Custo/hora (R$)'));
    await user.type(screen.getByLabelText('Custo/hora (R$)'), '64.25');

    await user.click(screen.getByRole('button', { name: /criar centro de trabalho/i }));

    await waitFor(() => expect(mockedWorkCentersApi.createWorkCenter).toHaveBeenCalledTimes(1));
    expect(mockedWorkCentersApi.createWorkCenter.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        code: 'col-01',
        name: 'Colagem',
        cost_per_hour: 64.25,
      }),
    );
  });

  it('carrega e envia custo/hora ao editar centro de trabalho', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('BOB-01');
    await user.click(screen.getByTitle('Editar'));

    const costInput = await screen.findByLabelText('Custo/hora (R$)');
    expect(costInput).toHaveValue(75.5);

    await user.clear(costInput);
    await user.type(costInput, '88.25');
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }));

    await waitFor(() => expect(mockedWorkCentersApi.updateWorkCenter).toHaveBeenCalledTimes(1));
    expect(mockedWorkCentersApi.updateWorkCenter.mock.calls[0][0]).toBe(7);
    expect(mockedWorkCentersApi.updateWorkCenter.mock.calls[0][1]).toEqual(
      expect.objectContaining({ cost_per_hour: 88.25 }),
    );
  });
});

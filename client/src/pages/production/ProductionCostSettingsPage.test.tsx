import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as productionCostSettingsApi from '@/api/productionCostSettings';
import ProductionCostSettingsPage from './ProductionCostSettingsPage';

vi.mock('@/api/productionCostSettings');

const mockedApi = vi.mocked(productionCostSettingsApi);

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ProductionCostSettingsPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedApi.getProductionCostSettings.mockResolvedValue({
    id: 1,
    overhead_calculation_basis: 'material_labor',
    overhead_rate_percent: '12.5',
    default_labor_rate_per_hour: '48.75',
  });
  mockedApi.updateProductionCostSettings.mockResolvedValue({
    id: 1,
    overhead_calculation_basis: 'labor_only',
    overhead_rate_percent: '15',
    default_labor_rate_per_hour: '55',
  });
});

describe('ProductionCostSettingsPage', () => {
  it('carrega a configuração atual e envia os parâmetros atualizados', async () => {
    const user = userEvent.setup();
    renderPage();

    const laborRateInput = await screen.findByLabelText('Taxa padrão mão de obra (R$/h)');
    expect(laborRateInput).toHaveValue(48.75);

    await user.clear(laborRateInput);
    await user.type(laborRateInput, '55');
    await user.clear(screen.getByLabelText('Overhead (%)'));
    await user.type(screen.getByLabelText('Overhead (%)'), '15');
    await user.selectOptions(screen.getByLabelText('Base do overhead'), 'labor_only');
    await user.click(screen.getByRole('button', { name: /salvar configuração/i }));

    await waitFor(() => expect(mockedApi.updateProductionCostSettings).toHaveBeenCalledTimes(1));
    expect(mockedApi.updateProductionCostSettings.mock.calls[0][0]).toEqual({
      overhead_calculation_basis: 'labor_only',
      overhead_rate_percent: 15,
      default_labor_rate_per_hour: 55,
    });
    expect(await screen.findByText('Configuração de custeio salva.')).toBeInTheDocument();
  });
});

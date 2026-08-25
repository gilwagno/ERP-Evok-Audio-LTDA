import { httpClient } from './httpClient';
import type { ItemResponse } from './types';

export type OverheadCalculationBasis = 'material_labor' | 'labor_only' | 'material_only';

export interface ProductionCostSettings {
  id: number;
  overhead_calculation_basis: OverheadCalculationBasis;
  overhead_rate_percent: number | string;
  default_labor_rate_per_hour: number | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateProductionCostSettingsInput {
  overhead_calculation_basis: OverheadCalculationBasis;
  overhead_rate_percent: number;
  default_labor_rate_per_hour: number;
}

export async function getProductionCostSettings() {
  const { data } = await httpClient.get<ItemResponse<ProductionCostSettings>>('/api/production/cost-settings');
  return data.data;
}

export async function updateProductionCostSettings(input: UpdateProductionCostSettingsInput) {
  const { data } = await httpClient.put<ItemResponse<ProductionCostSettings>>('/api/production/cost-settings', input);
  return data.data;
}

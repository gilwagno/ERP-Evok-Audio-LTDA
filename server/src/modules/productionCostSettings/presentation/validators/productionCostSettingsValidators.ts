import { z } from 'zod';
import { ValidationError } from '../../../../errors';

export const overheadCalculationBasisValues = ['material_labor', 'labor_only', 'material_only'] as const;
export const maxOverheadRatePercent = 999.999999;

export const upsertProductionCostSettingsSchema = z.object({
  overhead_calculation_basis: z.enum(overheadCalculationBasisValues),
  overhead_rate_percent: z.number().min(0).max(maxOverheadRatePercent),
  default_labor_rate_per_hour: z.number().min(0),
}).strict();

export function handleZodError(error: any): never {
  if (error?.issues) {
    throw new ValidationError('Payload invalido.', error.issues);
  }
  throw error;
}

module.exports = {
  overheadCalculationBasisValues,
  maxOverheadRatePercent,
  upsertProductionCostSettingsSchema,
  handleZodError,
};

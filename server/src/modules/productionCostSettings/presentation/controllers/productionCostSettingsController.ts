import type { Request, Response, NextFunction } from 'express';

const { logAction } = require('../../../../services/auditLogService');
const SequelizeProductionCostSettingsRepository = require('../../infrastructure/sequelize/SequelizeProductionCostSettingsRepository');
const GetProductionCostSettingsUseCase = require('../../application/use-cases/GetProductionCostSettingsUseCase');
const UpsertProductionCostSettingsUseCase = require('../../application/use-cases/UpsertProductionCostSettingsUseCase');
const {
  upsertProductionCostSettingsSchema,
  handleZodError,
} = require('../validators/productionCostSettingsValidators');

const productionCostSettingsRepository = new SequelizeProductionCostSettingsRepository();

/** `GET /api/production/cost-settings` — retorna configuracao ou defaults sem criar registro. */
exports.get = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const useCase = new GetProductionCostSettingsUseCase(productionCostSettingsRepository);
    const settings = await useCase.execute();
    res.json({ success: true, data: settings });
  } catch (error) { next(error); }
};

/** `PUT /api/production/cost-settings` — cria/atualiza a configuracao singleton id=1. */
exports.upsert = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = upsertProductionCostSettingsSchema.safeParse(req.body);
    if (!parsed.success) handleZodError(parsed.error);

    const useCase = new UpsertProductionCostSettingsUseCase(productionCostSettingsRepository);
    const settings = await useCase.execute(parsed.data);

    logAction(req, {
      action: 'update',
      entityType: 'ProductionCostSettings',
      entityId: 1,
      entityDescription: 'Configuracao de custeio de producao',
      newValues: {
        overhead_calculation_basis: settings?.overhead_calculation_basis,
        overhead_rate_percent: settings?.overhead_rate_percent,
        default_labor_rate_per_hour: settings?.default_labor_rate_per_hour,
      },
      description: 'Configuracao de custeio de producao atualizada',
    });

    res.json({ success: true, data: settings });
  } catch (error) { next(error); }
};

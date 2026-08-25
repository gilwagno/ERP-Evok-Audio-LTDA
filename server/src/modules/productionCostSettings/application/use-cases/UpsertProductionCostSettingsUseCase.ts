const UseCase = require('../../../../shared/application/UseCase');

type OverheadCalculationBasis = 'material_labor' | 'labor_only' | 'material_only';

interface UpsertProductionCostSettingsInput {
  overhead_calculation_basis: OverheadCalculationBasis;
  overhead_rate_percent: number;
  default_labor_rate_per_hour: number;
}

function toPlain(settings: any) {
  return settings?.get ? settings.get({ plain: true }) : settings;
}

/** Cria ou atualiza a configuracao singleton de custeio de producao (`id=1`). */
class UpsertProductionCostSettingsUseCase extends UseCase {
  productionCostSettingsRepository: any;

  constructor(productionCostSettingsRepository: any) {
    super();
    this.productionCostSettingsRepository = productionCostSettingsRepository;
  }

  async execute(input: UpsertProductionCostSettingsInput) {
    const settings = await this.productionCostSettingsRepository.upsert({
      overhead_calculation_basis: input.overhead_calculation_basis,
      overhead_rate_percent: input.overhead_rate_percent,
      default_labor_rate_per_hour: input.default_labor_rate_per_hour,
    });
    return toPlain(settings);
  }
}

export = UpsertProductionCostSettingsUseCase;

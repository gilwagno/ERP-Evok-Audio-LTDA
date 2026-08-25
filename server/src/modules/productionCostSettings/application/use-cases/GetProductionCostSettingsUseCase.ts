const UseCase = require('../../../../shared/application/UseCase');

const DEFAULT_PRODUCTION_COST_SETTINGS = {
  id: 1,
  overhead_calculation_basis: 'material_labor',
  overhead_rate_percent: 0,
  default_labor_rate_per_hour: 0,
};

function toPlain(settings: any) {
  return settings?.get ? settings.get({ plain: true }) : settings;
}

/**
 * Busca a configuracao de custeio de producao, retornando defaults neutros se
 * a linha singleton ainda nao existir. Nao cria registro no GET.
 */
class GetProductionCostSettingsUseCase extends UseCase {
  productionCostSettingsRepository: any;

  constructor(productionCostSettingsRepository: any) {
    super();
    this.productionCostSettingsRepository = productionCostSettingsRepository;
  }

  async execute() {
    const settings = await this.productionCostSettingsRepository.find();
    if (!settings) return DEFAULT_PRODUCTION_COST_SETTINGS;
    return toPlain(settings);
  }
}

export = GetProductionCostSettingsUseCase;

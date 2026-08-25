/**
 * Contrato do repositório de `production_cost_settings` (singleton id=1).
 *
 * @module modules/productionCostSettings/domain/repositories/ProductionCostSettingsRepository
 */

class ProductionCostSettingsRepository {
  async find(): Promise<any | null> {
    throw new Error('ProductionCostSettingsRepository.find nao implementado.');
  }

  async upsert(_data: Record<string, unknown>): Promise<any> {
    throw new Error('ProductionCostSettingsRepository.upsert nao implementado.');
  }
}

export = ProductionCostSettingsRepository;

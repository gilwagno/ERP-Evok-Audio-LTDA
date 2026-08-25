import ProductionCostSettingsRepository = require('../../domain/repositories/ProductionCostSettingsRepository');

const { ProductionCostSettings }: any = require('../../../../models/index');

/**
 * Implementacao Sequelize/PostgreSQL do singleton `production_cost_settings`.
 *
 * @module modules/productionCostSettings/infrastructure/sequelize/SequelizeProductionCostSettingsRepository
 */
class SequelizeProductionCostSettingsRepository extends ProductionCostSettingsRepository {
  async find() {
    return ProductionCostSettings.findByPk(1);
  }

  async upsert(data: Record<string, unknown>) {
    const existing = await ProductionCostSettings.findByPk(1);
    if (existing) {
      await existing.update(data);
      return existing;
    }
    return ProductionCostSettings.create({ id: 1, ...data });
  }
}

export = SequelizeProductionCostSettingsRepository;

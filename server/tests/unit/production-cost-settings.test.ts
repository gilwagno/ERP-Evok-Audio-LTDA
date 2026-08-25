/**
 * Testes da API operacional de `production_cost_settings` (singleton id=1).
 *
 * Cobre defaults sem registro e upsert sem conectar no banco real.
 *
 * @group unit
 */

const mockProductionCostSettings = {
  findByPk: jest.fn(),
  create: jest.fn(),
};

jest.mock('../../src/models/index', () => ({
  ProductionCostSettings: mockProductionCostSettings,
}));

jest.mock('../../src/services/auditLogService', () => ({
  logAction: jest.fn(),
}));

import GetProductionCostSettingsUseCase = require('../../src/modules/productionCostSettings/application/use-cases/GetProductionCostSettingsUseCase');
import UpsertProductionCostSettingsUseCase = require('../../src/modules/productionCostSettings/application/use-cases/UpsertProductionCostSettingsUseCase');
import SequelizeProductionCostSettingsRepository = require('../../src/modules/productionCostSettings/infrastructure/sequelize/SequelizeProductionCostSettingsRepository');
const controller = require('../../src/modules/productionCostSettings/presentation/controllers/productionCostSettingsController');
const { logAction } = require('../../src/services/auditLogService');

function makeRes() {
  return {
    json: jest.fn(),
  };
}

function modelRow(data: Record<string, any>) {
  return { ...data, get: () => data, update: jest.fn(async function update(this: any, changes: Record<string, any>) {
    Object.assign(data, changes);
    return this;
  }) };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GetProductionCostSettingsUseCase', () => {
  it('retorna defaults sem criar registro quando production_cost_settings id=1 nao existe', async () => {
    const repository = { find: jest.fn(async () => null) };
    const result = await new GetProductionCostSettingsUseCase(repository).execute();

    expect(result).toEqual({
      id: 1,
      overhead_calculation_basis: 'material_labor',
      overhead_rate_percent: 0,
      default_labor_rate_per_hour: 0,
    });
    expect(repository.find).toHaveBeenCalledTimes(1);
  });
});

describe('SequelizeProductionCostSettingsRepository', () => {
  it('faz upsert criando id=1 quando nao existe registro', async () => {
    mockProductionCostSettings.findByPk.mockResolvedValue(null);
    mockProductionCostSettings.create.mockImplementation(async (data: any) => data);
    const repository = new SequelizeProductionCostSettingsRepository();

    const payload = {
      overhead_calculation_basis: 'labor_only',
      overhead_rate_percent: 12.5,
      default_labor_rate_per_hour: 43.75,
    };

    const result = await repository.upsert(payload);

    expect(mockProductionCostSettings.findByPk).toHaveBeenCalledWith(1);
    expect(mockProductionCostSettings.create).toHaveBeenCalledWith({ id: 1, ...payload });
    expect(result).toEqual({ id: 1, ...payload });
  });

  it('faz upsert atualizando id=1 quando o registro ja existe', async () => {
    const existing = modelRow({
      id: 1,
      overhead_calculation_basis: 'material_labor',
      overhead_rate_percent: 0,
      default_labor_rate_per_hour: 0,
    });
    mockProductionCostSettings.findByPk.mockResolvedValue(existing);
    const repository = new SequelizeProductionCostSettingsRepository();

    const payload = {
      overhead_calculation_basis: 'material_only',
      overhead_rate_percent: 7.25,
      default_labor_rate_per_hour: 55,
    };

    const result = await repository.upsert(payload);

    expect(existing.update).toHaveBeenCalledWith(payload);
    expect(mockProductionCostSettings.create).not.toHaveBeenCalled();
    expect(result).toBe(existing);
  });
});

describe('productionCostSettingsController', () => {
  it('GET / retorna defaults sem registro no envelope da API', async () => {
    mockProductionCostSettings.findByPk.mockResolvedValue(null);
    const res = makeRes();
    const next = jest.fn();

    await controller.get({} as any, res as any, next);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        id: 1,
        overhead_calculation_basis: 'material_labor',
        overhead_rate_percent: 0,
        default_labor_rate_per_hour: 0,
      },
    });
    expect(mockProductionCostSettings.create).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('PUT / valida payload strict, faz upsert e audita com logAction', async () => {
    mockProductionCostSettings.findByPk.mockResolvedValue(null);
    mockProductionCostSettings.create.mockImplementation(async (data: any) => modelRow(data));
    const req = {
      body: {
        overhead_calculation_basis: 'labor_only',
        overhead_rate_percent: 18.5,
        default_labor_rate_per_hour: 62,
      },
      user: { id: 9 },
    };
    const res = makeRes();
    const next = jest.fn();

    await controller.upsert(req as any, res as any, next);

    expect(mockProductionCostSettings.create).toHaveBeenCalledWith({ id: 1, ...req.body });
    expect(logAction).toHaveBeenCalledWith(req, expect.objectContaining({
      action: 'update',
      entityType: 'ProductionCostSettings',
      entityId: 1,
      newValues: req.body,
    }));
    expect(res.json).toHaveBeenCalledWith({ success: true, data: { id: 1, ...req.body } });
    expect(next).not.toHaveBeenCalled();
  });

  it('PUT / rejeita overhead acima do limite do campo decimal', async () => {
    const req = {
      body: {
        overhead_calculation_basis: 'labor_only',
        overhead_rate_percent: 1000,
        default_labor_rate_per_hour: 62,
      },
      user: { id: 9 },
    };
    const res = makeRes();
    const next = jest.fn();

    await controller.upsert(req as any, res as any, next);

    expect(mockProductionCostSettings.findByPk).not.toHaveBeenCalled();
    expect(mockProductionCostSettings.create).not.toHaveBeenCalled();
    expect(logAction).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'Payload invalido.' }));
  });
});

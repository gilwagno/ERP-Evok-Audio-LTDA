/**
 * Rotas de configuracao de custeio de producao (`production_cost_settings`).
 *
 * RBAC: exige aprovacao em `producao`, pois estes parametros afetam o custeio real das OPs.
 *
 * @module modules/productionCostSettings/presentation/routes/productionCostSettings
 */

import express = require('express');
const { authenticate, authorizeModule }: any = require('../../../../middlewares/auth');
const productionCostSettingsController: any = require('../controllers/productionCostSettingsController');

const router = express.Router();

router.get('/', authenticate, authorizeModule('producao', 'approve'), productionCostSettingsController.get);
router.put('/', authenticate, authorizeModule('producao', 'approve'), productionCostSettingsController.upsert);

export = router;

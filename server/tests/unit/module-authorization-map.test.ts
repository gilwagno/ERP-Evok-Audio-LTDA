/**
 * Guarda de RBAC: garante que todo arquivo de rota de módulo de negócio usa
 * o middleware `authorizeModule` do modelo de Perfis de Acesso.
 *
 * Módulos excluídos desta checagem:
 * - `users`, `auditLogs`, `accessProfiles`: administração global, exclusiva
 *   do papel `admin`.
 * - `auth`: rotas públicas de autenticação.
 * - `webhooks`: integrações de sistema externo.
 * - `intelligentAuditor`: funcionalidade administrativa isolada.
 * - `categories`, `departments`, `employees`, `fiscal`, `maintenance`,
 *   `serviceOrders`: rotas com regra própria ou ainda sem chave dedicada de
 *   permissão por área.
 *
 * @module tests/unit/module-authorization-map
 */

import fs from 'fs';
import path from 'path';

const ROUTES_ROOT = path.resolve(__dirname, '../../src/modules');

/**
 * Módulos (nome da pasta em `src/modules/`) que devem usar
 * `authorizeModule` em TODAS as rotas de negócio autenticadas.
 */
const MODULES_REQUIRING_AUTHORIZE_MODULE = [
  'products',
  'items',
  'inventory', // inventory.ts + inventoryCounts.ts
  'sales',
  'clients',
  'purchases',
  'purchaseRequisitions',
  'rfq',
  'comex',
  'suppliers',
  'production', // productionOrders.ts
  'bom',
  'mrp',
  'workCenters',
  'productionCostSettings',
  // Plano Mestre de Produção: caminho operacional de produção com acesso
  // controlado pelo módulo do PCP/MRP.
  'masterProduction',
  'nonConformities',
  // Inspeções de qualidade e diagnóstico do gate de liberação de lote.
  'quality',
  'assets',
  'traceability',
  'financial',
  'reports',
  'dashboard',
  'mobileInventory',
  'laboratory',
  'engineering',
  'sst',
  'ti',
  'facilities',
  'marketing',
  'juridico',
  'accounting',
  'treasury',
  'budget',
  // Rotas de RH dedicadas ao módulo de área. Não confundir com `employees`,
  // que tem regra própria e continua na lista de excluídos.
  'rh',
  // Carga de cadastro por planilha. Simular/importar exige autorização nos
  // módulos que protegem cadastro de itens e estrutura de produto.
  'spreadsheetImport',
  // Diretoria: organograma executivo, planejamento estratégico, atas de
  // reunião e riscos corporativos.
  'directorate',
];

/**
 * Módulos deliberadamente fora desta checagem. Listados explicitamente para
 * que a lista acima + esta lista cubram 100% de `src/modules/*`.
 */
const MODULES_EXCLUDED = [
  'accessProfiles',
  'auditLogs',
  'auth',
  'webhooks',
  'intelligentAuditor',
  'categories',
  'departments',
  'employees',
  'fiscal',
  'maintenance',
  'serviceOrders',
  'users',
];

function listRouteFiles(moduleDir: string): string[] {
  const routesDir = path.join(ROUTES_ROOT, moduleDir, 'presentation', 'routes');
  if (!fs.existsSync(routesDir)) {
    return [];
  }
  return fs
    .readdirSync(routesDir)
    .filter((file) => file.endsWith('.ts'))
    .map((file) => path.join(routesDir, file));
}

describe('module-authorization-map (guarda anti-regressão authorizeModule)', () => {
  it('cobre 100% das pastas de src/modules com a lista de exigidos + excluídos', () => {
    const allModuleDirs = fs
      .readdirSync(ROUTES_ROOT, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);

    const covered = new Set([...MODULES_REQUIRING_AUTHORIZE_MODULE, ...MODULES_EXCLUDED]);
    const uncovered = allModuleDirs.filter((dir) => !covered.has(dir));

    expect(uncovered).toEqual([]);
  });

  it.each(MODULES_REQUIRING_AUTHORIZE_MODULE)(
    'modulo "%s": todo arquivo de rota importa e usa authorizeModule',
    (moduleDir) => {
      const routeFiles = listRouteFiles(moduleDir);

      expect(routeFiles.length).toBeGreaterThan(0);

      for (const filePath of routeFiles) {
        const content = fs.readFileSync(filePath, 'utf-8');

        // Import (require ou destructuring) do middleware.
        expect(content).toMatch(/authorizeModule/);

        // Pelo menos uma chamada `authorizeModule(...)` de fato usada em
        // uma rota (não apenas importada e não utilizada).
        const usageMatches = content.match(/authorizeModule\(\s*['"][a-z_.]+['"]/g) ?? [];
        expect(usageMatches.length).toBeGreaterThan(0);
      }
    },
  );

  /**
   * `laboratory` e `engineering` mantêm autorização composta
   * (`authorizeModule(...)` + `authorize(role)`). A checagem anterior, de uso
   * obrigatório de `authorizeModule`, continua valendo para os dois.
   */
  const MODULES_SUBSTITUTED_NOT_STACKED = MODULES_REQUIRING_AUTHORIZE_MODULE.filter(
    (moduleDir) => moduleDir !== 'laboratory' && moduleDir !== 'engineering',
  );

  it('nenhum arquivo de rota dos módulos migrados neste retrofit usa mais authorize(role) para escrita comum', () => {
    for (const moduleDir of MODULES_SUBSTITUTED_NOT_STACKED) {
      const routeFiles = listRouteFiles(moduleDir);

      for (const filePath of routeFiles) {
        const content = fs
          .readFileSync(filePath, 'utf-8')
          // Remove comentários de bloco JSDoc (`/** ... */`) antes de
          // procurar chamadas reais de codigo — alguns cabecalhos mencionam
          // `authorize(role)` em prosa (dentro de backticks),
          // o que nao deve ser confundido com uma chamada de middleware.
          .replace(/\/\*[\s\S]*?\*\//g, '');

        // `authorize(` (chamada legada de role, fora de comentarios) não
        // deve mais aparecer nestes módulos — retrofit substitui, não
        // empilha (§8). O `[^.]` evita falso-positivo em
        // `authorizeModule(` (que termina em `...Module(`, nunca em
        // `.authorize(`).
        const legacyAuthorizeCalls = content.match(/(?<!Module)\bauthorize\(/g) ?? [];
        expect(legacyAuthorizeCalls).toEqual([]);
      }
    }
  });
});

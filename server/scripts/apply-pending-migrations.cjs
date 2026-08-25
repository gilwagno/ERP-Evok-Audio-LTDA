/**
 * Aplica migrations pendentes na ordem lexicográfica, registrando em
 * "SequelizeMeta" — método validado nos blocos SST/TI/JUR (2026-08-07).
 *
 * NÃO usar `npm run migration:up` cru neste banco: o SequelizeMeta local
 * tem histórico aplicado fora de ordem (SST/TI antes do lote 20260806-*),
 * e o runner padrão diverge. Este script é idempotente: pula o que já está
 * registrado e aplica só o que falta, na ordem correta.
 *
 * Uso (da raiz do repo ou de server/), sem defaults de ambiente:
 *   node server/scripts/apply-pending-migrations.cjs --env=test --target=test
 *   node server/scripts/apply-pending-migrations.cjs --env=ci --target=ci "^20260807"
 *   node server/scripts/apply-pending-migrations.cjs --env=production --target=production --confirm
 *
 * Requer server/.env com DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD
 * (Postgres do docker compose exposto em localhost:5432).
 *
 * Guarda fail-closed: `--env` e `--target` são obrigatórios e devem ser iguais
 * a `test`, `ci` ou `production`. Produção exige `--confirm`. Para `test`/`ci`,
 * `DB_NAME` também precisa conter `test` ou `ci` para reduzir risco de apontar
 * o script para um banco operacional por engano.
 */
const fs = require('fs');
const path = require('path');

const SERVER = path.resolve(__dirname, '..');

function fail(message) {
  console.error(message);
  process.exit(1);
}

function parseArgs(argv) {
  const parsed = { env: undefined, target: undefined, confirm: false, pattern: '.' };
  let positionalCount = 0;

  for (const arg of argv) {
    if (arg.startsWith('--env=')) {
      parsed.env = arg.slice('--env='.length);
    } else if (arg.startsWith('--target=')) {
      parsed.target = arg.slice('--target='.length);
    } else if (arg === '--confirm') {
      parsed.confirm = true;
    } else if (arg.startsWith('--')) {
      fail(`Flag desconhecida: ${arg}`);
    } else {
      positionalCount += 1;
      if (positionalCount > 1) fail('Informe no máximo um filtro regex posicional.');
      parsed.pattern = arg;
    }
  }

  return parsed;
}

const options = parseArgs(process.argv.slice(2));
const allowedEnvs = new Set(['test', 'ci', 'production']);

if (!options.env || !options.target) fail('Informe --env=<test|ci|production> e --target=<test|ci|production>.');
if (!allowedEnvs.has(options.env)) fail(`Ambiente inválido: ${options.env}`);
if (!allowedEnvs.has(options.target)) fail(`Destino inválido: ${options.target}`);
if (options.env !== options.target) fail(`Ambiente e destino divergentes: env=${options.env}, target=${options.target}`);
if (options.env === 'production' && !options.confirm) fail('Produção exige confirmação explícita com --confirm.');

const pattern = new RegExp(options.pattern);

require(path.join(SERVER, 'node_modules', 'dotenv')).config({ path: path.join(SERVER, '.env') });

const dbName = process.env.DB_NAME;
if (!dbName) fail('DB_NAME deve estar definido em server/.env.');
if ((options.env === 'test' || options.env === 'ci') && !/(test|ci)/i.test(dbName)) {
  fail(`DB_NAME inseguro para ${options.env}: deve conter "test" ou "ci".`);
}

const { Sequelize } = require(path.join(SERVER, 'node_modules', 'sequelize'));
const sequelize = new Sequelize(
  dbName,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    dialect: 'postgres',
    logging: false,
  }
);

(async () => {
  const qi = sequelize.getQueryInterface();
  const [applied] = await sequelize.query('SELECT name FROM "SequelizeMeta"');
  const appliedSet = new Set(applied.map((r) => r.name));

  const files = fs
    .readdirSync(path.join(SERVER, 'migrations'))
    .filter((f) => f.endsWith('.cjs') || f.endsWith('.js'))
    .filter((f) => pattern.test(f))
    .sort();

  let count = 0;
  for (const f of files) {
    if (appliedSet.has(f)) continue;
    const mig = require(path.join(SERVER, 'migrations', f));
    process.stdout.write('APLICANDO: ' + f + ' ... ');
    await mig.up(qi, Sequelize);
    await sequelize.query('INSERT INTO "SequelizeMeta" (name) VALUES ($1)', { bind: [f] });
    console.log('OK');
    count += 1;
  }
  await sequelize.close();
  console.log(count === 0 ? 'Nada pendente.' : `Concluído: ${count} migration(s) aplicada(s).`);
})().catch((e) => {
  console.error('FALHA:', e.message);
  process.exit(1);
});

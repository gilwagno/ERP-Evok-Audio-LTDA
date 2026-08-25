# ERP EVOK AUDIO LTDA

ERP interno da Evok Audio para operacao administrativa, comercial, financeira,
industrial, fiscal, logistica, qualidade, RH, suprimentos e patrimonio.

O repositorio e um monorepo com backend em Node.js + TypeScript + PostgreSQL
(Sequelize) em `server/`, frontend React + Vite em `client/`, e aplicativos
auxiliares em `mobile/` e `tv/`.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Backend | Node.js, TypeScript, Express |
| Banco | PostgreSQL 16, Sequelize, migrations versionadas |
| Autenticacao | JWT |
| Frontend | React, TypeScript, Vite, React Router, TanStack Query |
| Testes | Jest no backend, Vitest no frontend |
| Infra | Docker e Docker Compose |

## Configuracao

Copie os exemplos de ambiente e preencha os valores locais:

```bash
cp .env.example .env
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Variaveis sensiveis, como `DB_PASSWORD`, `JWT_SECRET` e senhas iniciais, devem
ficar apenas em arquivos locais de ambiente. Elas nao devem ser commitadas.

## Banco De Dados

Para subir PostgreSQL local:

```bash
docker compose up -d
```

Para aplicar migrations do backend:

```bash
cd server
npm run migration:up
```

Guias relacionados:

- [Docker e PostgreSQL](docs/infra/DOCKER_POSTGRES_SETUP.md)
- [Modelo de dados](docs/database/DATABASE.md)
- [Setup de banco](docs/database/DATABASE_SETUP.md)

## Executando

```bash
npm run install-all
npm run server
npm run client
npm run dev
```

Health checks do backend:

- `GET /health/live`
- `GET /health/ready`

Scripts principais do backend:

```bash
cd server
npm run dev
npm run typecheck
npm run build
npm run migration:status
npm run test:unit
npm run test:integration
npm run test:edge
npm run test:e2e --prefix client
```

## Estrutura

```text
client/      Frontend web
server/      API, dominio, migrations, seeds e testes
mobile/      Aplicativo mobile
tv/          Aplicativo para TV
docs/        Documentacao tecnica, operacional e de negocio
scripts/     Automacoes operacionais
ops/         Rotinas de infraestrutura
```

## Documentacao

- [Indice de documentacao](docs/README.md)
- [API](docs/arquitetura/API.md)
- [Banco de dados](docs/database/DATABASE.md)
- [Deploy](docs/infra/DEPLOY.md)
- [Manual do usuario](docs/manual/00-MANUAL_DO_USUARIO.md)
- [Roadmap operacional](docs/ROADMAP.md)

## Seguranca

- Segredos vivem em `.env` local.
- O schema evolui por migrations versionadas.
- RBAC e trilha funcional de auditoria fazem parte do produto.
- Operacoes sensiveis devem registrar usuario, data/hora e contexto.

Software proprietario — EVOK AUDIO LTDA. Uso interno.

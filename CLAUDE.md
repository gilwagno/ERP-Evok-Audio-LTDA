# ERP Evok Audio — Guia Do Projeto

Este repositorio deve ser tratado como um produto ERP limpo. A camada historica
de auditoria, remediacao e orquestracao de agentes nao faz mais parte do fluxo
principal.

## Regras De Trabalho

- Preserve codigo de produto, migrations, testes e documentacao operacional.
- Nao remova funcionalidades de auditoria em runtime: `audit_logs`, `logAction`,
  RBAC, trilhas de usuario e controles de seguranca fazem parte do ERP.
- Nao commite segredos, arquivos `.env` reais, credenciais locais, logs locais
  ou artefatos gerados.
- Antes de alterar codigo, confira `git status --short`.
- Use PostgreSQL e Docker como baseline operacional.
- Evolucao de schema deve ser feita por migration versionada.
- Alteracoes com impacto em banco, API, autenticacao, permissoes, financeiro,
  estoque, fiscal ou producao devem ter teste ou validacao objetiva.

## Estrutura Principal

| Caminho | Conteudo |
| --- | --- |
| `server/` | API, dominio, models, migrations, seeds, scripts e testes |
| `client/` | Frontend web |
| `mobile/` | Aplicativo mobile |
| `tv/` | Aplicativo para TV |
| `docs/` | Documentacao tecnica, operacional e de negocio |
| `scripts/` | Automacoes operacionais |
| `ops/` | Rotinas de infraestrutura |

## Validacao Recomendada

Backend:

```bash
cd server
npm run typecheck
npm run build
npm run test:unit
npm run test:integration
npm run test:edge
```

Frontend:

```bash
cd client
npm run build
npm run test:e2e
```

Use validacoes menores quando a mudanca for pequena e localizada, mas registre
claramente o que foi ou nao foi executado.

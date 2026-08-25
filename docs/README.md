# Documentacao — ERP Evok Audio

Esta pasta concentra documentacao tecnica, operacional e de negocio do ERP.
Documentos historicos de auditoria e remediacao de desenvolvimento foram
retirados do fluxo principal para manter o repositorio focado no produto.

## Entrada Rapida

| Documento | Conteudo |
| --- | --- |
| [API](arquitetura/API.md) | Endpoints, payloads e erros |
| [Banco de dados](database/DATABASE.md) | Modelo de dados e historico tecnico do schema |
| [Setup de banco](database/DATABASE_SETUP.md) | Configuracao local do PostgreSQL |
| [Deploy](infra/DEPLOY.md) | Processo operacional de implantacao |
| [Manual do usuario](manual/00-MANUAL_DO_USUARIO.md) | Guia funcional para uso do ERP |
| [Roadmap](ROADMAP.md) | Pendencias atuais de produto, dados e infraestrutura |

## Pastas

| Pasta | Conteudo |
| --- | --- |
| `administrativo/` | Diretoria, TI, facilities, perfis de acesso e organograma |
| `arquitetura/` | Requisitos, API e diagramas |
| `business/` | Regras de negocio e especificacoes por bloco |
| `carga-inicial/` | Guia e arquivos de carga inicial |
| `comercial/` | Vendas e marketing |
| `database/` | Modelo conceitual, logico, fisico, dicionario e setup |
| `financeiro/` | Financeiro, contabilidade e tesouraria |
| `infra/` | Docker, deploy, backup e restore |
| `juridico/` | Contratos e propriedade intelectual |
| `logistica/` | Expedicao e estoque |
| `manual/` | Manual de uso |
| `modelos/` | Modelos de importacao e documentos reutilizaveis |
| `omnichannel/` | Assistente WhatsApp e integracoes de atendimento |
| `patrimonio/` | Ativos, ferramentas, manutencao e depreciacao |
| `producao/` | Engenharia, PCP, manufatura, roteiros, custos e BOM |
| `projeto/` | Plano, visao industrial e casos de uso |
| `qualidade/` | Controle de qualidade, testes acusticos e certificacoes |
| `rh/` | Funcionarios, folha, beneficios e frequencia |
| `seguranca_trabalho/` | SST e CIPA |
| `suprimentos/` | Compras e COMEX |
| `tributario/` | Regimes, ICMS, Receita Federal e Bloco K |

## Convencoes

- Documentos de area usam `00-README.md` como indice.
- Documentacao operacional deve apontar para comandos reproduziveis.
- Pendencias atuais devem ir para [ROADMAP.md](ROADMAP.md).
- Auditoria funcional do ERP, como `audit_logs` e rastreabilidade de acoes, e
  parte do produto e permanece documentada quando relevante.
- Testes E2E/browser do frontend usam Playwright em `client/tests/e2e`.

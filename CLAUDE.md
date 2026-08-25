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

## Gauntlet Loop (cobertura de teste do frontend — em andamento)

Estado mínimo para sobreviver a compactação/nova sessão. Progresso detalhado
em `workbench.md` (não recarregado automaticamente — abra manualmente).

- **Onda atual**: 1 (áreas sensíveis) — próxima subtarefa: `hr/`.
- **Fila, em ordem**: financial/ (aprovado, 47/50, branch `test/financial`
  com PR aberto) → hr/ (próxima) → juridico/ → sales/ → e2e vendas +
  limpeza `DashboardPage.tsx` → demais 23 módulos (maior → menor LOC,
  intercalando e2e compras/financeiro/RH).
- **Gabarito**: `client/src/pages/production/` (testes unitários +
  `client/tests/e2e/{bom,work-centers,production-cost-settings}.spec.ts`) —
  `public-routes.spec.ts` NÃO conta como gabarito do módulo production.
- **Rubrica (0-50)**: 0-44 reprovado; 45 cumpriu o pedido mas não é
  suficiente; 46 achou pendência real e não corrigiu (reprovado); 47 achou e
  corrigiu (aprovação mínima); 48-50 superou a expectativa de verdade.
  Achado fabricado/trivial é rejeitado como se não houvesse achado.
- **Execução**: 1 par executor/crítico ativo por vez, fila sequencial, sem
  paralelismo entre módulos. Crítico sempre roda a suíte de verdade, nunca
  aceita relato do executor, e entra sem contexto de tentativas anteriores.
  Diversidade de modelo obrigatória entre os dois papéis (usado até aqui:
  executor Sonnet 5, crítico Opus 5, em áreas sensíveis).
- **Metas de cobertura de linha (piso, não teto)**: financial/hr/juridico/sales
  90%+; demais módulos de negócio 80-90%; baixo risco (landing/shared) 70-80%.
- **CoreTriad removido deste repositório** (pull `d532ae2`) — este loop roda
  como trabalho de engenharia comum, sem findings formais/trilha VeriCore.
- **"Opus 4.8" do prompt original → Opus 5** (modelo robusto disponível).
- **Assistente WhatsApp** (docs/omnichannel/CONCEITO_ASSISTENTE_WHATSAPP.md,
  zero código): decisão humana registrada — segue ativo como backlog
  futuro, planejamento fica para depois deste loop. Nenhuma ação de código.
- **CI/CD (Action, gate de cobertura/mutação, branch protection)**: ainda
  não iniciado — entra como arquivo versionado primeiro; mudança real de
  settings do GitHub só com confirmação explícita antes de aplicar.
- **Checkpoint**: cada subtarefa aprovada (≥47) vira commit em branch
  `test/<modulo>` + push (sem `gh` CLI disponível neste ambiente — o link
  de "Create a pull request" do `git push` é reportado para abertura
  manual do PR), com `workbench.md` e esta seção atualizados **também na
  `main`**, não só na branch da subtarefa — o estado do loop não pode
  depender de merge de PR para sobreviver a uma nova sessão.

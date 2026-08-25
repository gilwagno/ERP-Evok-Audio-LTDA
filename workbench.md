# Gauntlet Loop — Cobertura de Teste do Frontend (workbench)

Acompanhamento humano do loop descrito no prompt "Gauntlet Loop — Finalização do
ERP-BOM". Ver `CLAUDE.md` seção "Gauntlet Loop" para o estado mínimo que
sobrevive a compactação/nova sessão.

Rubrica: 0-44 reprovado, 45 cumpriu o pedido (não é suficiente), 46 achou
pendência mas não corrigiu (reprovado), 47 achou e corrigiu (aprovação
mínima), 48-50 superou a expectativa.

## Fila (ordem de prioridade)

1. `financial/` — **aprovado (47/50)** — PR `test/financial`
2. `hr/` — **grande (11 arquivos, 6029 linhas, tamanho de production/), pré-cortado em 5 lotes:**
   - Lote 1 — **aprovado (47/50)** — branch `test/hr-lote1`
   - Lote 2 — **aprovado (47/50)** — branch `test/hr-lote2`
   - Lote 3 (próximo): `TerminationTab.tsx` (555) + `AbsencesTab.tsx` (566)
   - Lote 4: `BenefitsTab.tsx` (716) + `TrainingsTab.tsx` (716)
   - Lote 5: `AdmissionTab.tsx` (770) + `VacationTab.tsx` (795)
   - API: `client/src/api/hr.ts`, `client/src/api/employees.ts`
3. `juridico/`
4. `sales/`
5. e2e vendas (`sales/`) + limpeza `DashboardPage.tsx`
6. Pergunta humana: Assistente WhatsApp segue ativo? — **respondido: sim, continua ativo como backlog futuro, planejamento fica para depois deste loop. Nenhuma ação de código agora.**
7. Demais 23 módulos, maior → menor por LOC, intercalando e2e de compras/financeiro/RH

## Status por subtarefa

| Módulo/subtarefa | Status | Nota | Achado + correção | Cobertura antes → depois | PR |
|---|---|---|---|---|---|
| financial/ | aprovado | 47/50 | Selects opcionais "Tipo de nota"/"Centro de custo" no valor padrão (`""`) faziam o zod rejeitar silenciosamente — "Nova conta a pagar" não chamava a API nem mostrava erro. Corrigido com `setValueAs` convertendo `""` → `undefined` antes do resolver. Confirmado pelo crítico: teste falha sem a correção, passa com ela. | 0% → 91,1% linha (agregado do módulo; `FinancialPage.tsx` isolado 86,8%) | branch `test/financial` push feita — abrir em https://github.com/gilwagno/ERP-Evok-Audio-LTDA/pull/new/test/financial |

| hr/ lote 1 (HrPage, DepartmentsTab, EmployeeContractsTab) | aprovado | 47/50 | Diálogo "Decidir" do contrato oferecia a opção "Prorrogar" mesmo quando o contrato já tinha sido prorrogado uma vez (viola Art. 451 CLT) — o botão rápido já tinha essa guarda, o diálogo não. Corrigido condicionando a `<option>` a `!contract?.period_2_end_date`. Crítico confirmou a regra pré-existente no código (docblock, botão rápido, backend `ExtendEmployeeContractUseCase`) e a falha do teste sem a correção. | 0% → 91-96% linha nos 3 arquivos | branch `test/hr-lote1` push feita — abrir em https://github.com/gilwagno/ERP-Evok-Audio-LTDA/pull/new/test/hr-lote1 |

| hr/ lote 2 (AttendanceTab, EmployeesTab) | aprovado | 47/50 | Campo "Salário" opcional (`z.coerce.number().nonnegative().optional()`) convertia campo vazio em `0` em vez de ausente — `coerce` roda antes do `.optional()` ver a ausência. Funcionário sem salário informado era persistido como ganhando R$0,00. Corrigido com `setValueAs` no `register('salary', ...)`. Crítico reproduziu o bug do zod isoladamente e confirmou falha/passa por stash seletivo. Nota do crítico p/ próxima rodada: falta teste do caminho positivo (valor numérico realmente enviado) para blindar nos dois sentidos. | 0% → 98,8%/98,6% linha nos 2 arquivos | branch `test/hr-lote2` push feita — abrir em https://github.com/gilwagno/ERP-Evok-Audio-LTDA/pull/new/test/hr-lote2 |

### Financial — notas do crítico para a próxima rodada (não bloqueiam a aprovação)
- `updatePayableCostCenter`/`updateReceivableCostCenter` (reatribuição inline de centro de custo) mockados mas nunca exercitados/asseverados.
- Caminhos de erro de `payMutation`/`receiveMutation` (`window.alert`) sem teste.
- `@vitest/coverage-v8` não está declarado em `client/package.json` (resolve só transitivamente) e `coverage/` não está no `.gitignore` — resolver antes do gate de cobertura no CI (seção 5).

## Notas

- CoreTriad foi removido do repositório neste ciclo (pull `d532ae2`) — este
  loop roda como iniciativa de engenharia comum, sem findings formais.
- "Opus 4.8" do prompt original mapeado para **Opus 5** (modelo robusto
  disponível neste ambiente).
- Infraestrutura de CI/CD (Action, branch protection, Stryker) entra como
  arquivos versionados primeiro; mudanças reais de settings do GitHub só
  com confirmação explícita antes de aplicar.

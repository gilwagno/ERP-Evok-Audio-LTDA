# Gauntlet Loop (Harness Edition) — ERP com BOM

Versão enxuta da técnica Gauntlet Loop, adaptada para:
- rodar dentro da **harness** de uma ferramenta agêntica (Claude Code, Cursor
  Agent, etc.) — ou seja, usando os mecanismos nativos de subagente/tool da
  própria ferramenta, não um orquestrador externo;
- **no máximo 3 agentes/subagentes ativos** (orquestrador + executor +
  verificador), rodando em série por módulo, não em dezenas de paralelos;
- escolha explícita de **modelo, esforço e thinking** por etapa;
- fluxo de trabalho em **Git/GitHub**;
- domínio: um **ERP com módulo de BOM (Bill of Materials / Lista de Materiais)**.

Preencha os `[campos]` antes de colar na sua ferramenta agêntica.

---

## PROMPT

Você vai atuar dentro da **harness** desta ferramenta (ex: Claude Code) como
um **orquestrador**, com no máximo **2 subagentes auxiliares** (total: 3
agentes rodando por vez — orquestrador, executor, verificador). Não crie mais
subagentes que isso; se a tarefa for grande, quebre-a em **módulos
sequenciais**, reutilizando o mesmo par executor/verificador para cada módulo.

### 0. ANTES DE QUALQUER CÓDIGO — MAPEAMENTO OBRIGATÓRIO

Este repo já tem convenções próprias documentadas. Antes do Executor tocar em
qualquer arquivo, ele deve, nesta ordem:

1. Ler `CLAUDE.md` (raiz) — instruções específicas para agentes de código
   neste projeto. Essas instruções têm prioridade sobre suposições genéricas
   deste prompt em caso de conflito.
2. Ler `CONTRIBUTING.md` (raiz) — convenções de contribuição/commit/branch.
3. Ter em mente a estrutura real do repo: `server/` (backend), `client/`
   (frontend Vite+TS), `mobile/`, `tv/`, `ops/`, `scripts/`. Ao criar/editar
   telas do BOM, trabalhar em `client/src/`; ao criar rotas/lógica de
   negócio, em `server/`. Confirmar convenção de pastas dentro de cada um
   (ex.: onde ficam componentes, hooks, services) olhando exemplos já
   existentes antes de criar arquivo novo do zero.
4. Ler `docs/README.md` (índice geral da documentação) e
   `docs/00-ESTRUTURA_ORGANIZACIONAL.md` primeiro, para entender o mapa
   completo de áreas antes de ir direto pra `producao/`. Depois ler
   `docs/producao/00-README.md` e `docs/ROADMAP.md` (já cobertos na seção
   5.1) e também `docs/database/DATABASE.md` para entender o schema atual
   antes de propor qualquer tabela/campo novo.
5. Se durante o trabalho de BOM surgir algo relacionado a problema/erro em
   produção (não confundir com o módulo de "Produção/Manufatura" do
   organograma), verificar se já existe padrão de registro em
   `docs/incidentes/` antes de criar documentação nova do zero.
6. Se for mexer em telas/componentes, checar `docs/design/` para respeitar o
   design system já definido, em vez de inventar estilo novo.
7. **Atenção**: existe `docs/API.md` na raiz **e** `docs/arquitetura/API.md`.
   O `docs/README.md` aponta `arquitetura/API.md` como o oficial — confirme
   qual dos dois está atualizado antes de usar como referência; se forem
   divergentes, isso é uma inconsistência de documentação a reportar, não a
   resolver por conta própria dentro do escopo do módulo de BOM.
8. Rodar `git status` antes de começar. Se já houver mudanças não
   commitadas no repo (fora do controle deste loop), reportar isso ao
   usuário antes de prosseguir — não misturar essas alterações pré-existentes
   com os commits do Gauntlet Loop.

Só depois desse mapeamento o Orquestrador deve quebrar o trabalho em módulos.

Este **não é** um ERP do zero: já existe em produção, com 17 departamentos
seedados (`server/src/config/seeds.ts`), diretorias no banco (`directorates`,
desde 2026-08-11), RBAC por `access_profiles.department_id`, e documentação
funcional organizada em `docs/<área>/00-README.md`.

O módulo de **BOM (Bill of Materials)** pertence ao departamento **PCP (04)**
e **Engenharia do Produto (03)**, dentro da área `producao/` (que cobre
ENG, PCP e PROD), e está listado como pendência real no
`docs/ROADMAP.md`. A meta é **implementar/completar o módulo de BOM**
respeitando a estrutura organizacional e de dados já existente, não recriar o
sistema.

Escopo puxado diretamente do roadmap real (`docs/ROADMAP.md`), seção
"Cadastro inicial" e "Produção e custos" — use isso como a fonte da verdade
do que entra na v1, não invente escopo novo sem checar lá antes:

- Cadastrar produtos acabados reais
- Montar BOMs de produtos acabados e subconjuntos (multinível)
- Configurar custo/hora dos centros de trabalho
- Cadastrar roteiros ativos para os produtos que serão produzidos
- Criar interface/rotina operacional para `production_cost_settings`
- Corrigir unidades de medida de insumos pendentes (ex.: cola, cordoalha) e
  preencher custo padrão de itens zerados — pré-requisito para o custeio da
  BOM fechar certo

### Conceitos de BOM a considerar no design (mesmo que a v1 não implemente tudo)

Estes conceitos são padrão em sistemas de BOM reais e vale o Orquestrador
decidir explicitamente se entram na v1 ou ficam documentados como próximo
passo — mas não ignorar por desconhecimento:

- **EBOM vs MBOM**: a BOM de Engenharia (como o produto foi projetado) pode
  divergir da BOM de Manufatura (como é de fato montado na linha). Se o
  ROADMAP não distinguir isso ainda, decida se a v1 trata como uma BOM só
  (mais simples) ou já separa os dois desde o início — mudar depois é caro.
- **Controle de revisão**: toda alteração em item ou estrutura de BOM deveria
  gerar uma versão nova, sem sobrescrever a anterior (rastreabilidade).
  Um fluxo formal de Ordem de Mudança de Engenharia (ECO) pode ficar para
  depois, mas versionamento básico (nunca sobrescrever) deveria entrar já na v1.
- **BOM achatada (flattened)**: relatório que soma o consumo total de cada
  peça através de todos os níveis para uma unidade do produto final — útil
  pra compras/estoque e é um bom caso de teste pra validar se a explosão
  multinível está matematicamente certa (soma bate com o cálculo manual).

Stack confirmada: TypeScript em todo o monorepo. **Frontend web em
`client/`** (Vite + TS, com `vite.config.ts`, `vitest.config.ts`,
`tsconfig.app.json`/`tsconfig.node.json` — separado do `server/`, não
embutido nele). Backend em `server/`. PostgreSQL como banco
(`docs/database/DATABASE.md` e `DATABASE_SETUP.md`). Monorepo com `server/`,
`client/`, `mobile/`, `tv/`, `ops/`, `scripts/`. Testes unitários com guardas
de estrutura organizacional (`server/tests/unit/*.test.ts`). Documentação
viva em `docs/producao/00-README.md`.

Escopo da v1: [confirme — sugestão: "cadastro/ajuste de itens e unidades de
medida pendentes → BOM multinível com custeio recursivo → custo/hora dos
centros de trabalho → roteiros ativos", nessa ordem, porque cada etapa
depende da anterior fechar certo]

### 1. REFERÊNCIA CONCRETA POR MÓDULO (evita o erro mais comum da técnica)

A falha mais comum do Gauntlet Loop, segundo quem criou a técnica, é o
Verificador julgar contra um padrão vago — sem nada real pra comparar, ele
inventa a régua e acaba aprovando qualquer coisa. Pra evitar isso aqui:

Antes de começar cada módulo, o Orquestrador define **uma referência
concreta e conferível** contra a qual o Verificador vai comparar o
resultado. Não pode ser "boa qualidade" ou "nível profissional" — tem que
ser algo específico que dê pra abrir/ler/rodar de verdade. Duas formas
válidas de referência — use a que fizer mais sentido por módulo:

- **(a) Referência real**: um produto/tela que já existe e dá pra comparar
  lado a lado.
  - Módulo de BOM multinível: como o Odoo ou o SAP Business One mostram uma
    árvore de BOM (o Verificador pode buscar screenshots/documentação
    pública desses sistemas).
  - Telas novas: o **padrão visual já usado em outras telas do `client/`**
    (consistência com o que já existe no próprio ERP é sempre disponível,
    mesmo sem benchmark externo).
- **(b) Critérios objetivos e mensuráveis**: quando não existe um
  equivalente direto pra comparar (ex.: a regra de custeio específica desta
  fábrica, que não tem gabarito externo), troque a referência por uma lista
  de critérios checáveis — nunca deixe como "correto" sem dizer o que torna
  correto.
  - Módulo de custeio: não "custo parece certo", mas "recalcula certo nos 3
    cenários X, Y, Z definidos com base em `docs/producao/00-README.md` (se
    ele já descrever a regra) ou validados com quem entende do processo real
    da fábrica".

Isso não substitui o corte de nota ≥ 80 nem a exigência do Orquestrador ficar
impressionado (seções 5 e 2) — é o que dá **base concreta** pra essas duas
coisas não virarem opinião solta.

### 2. ARQUITETURA DE AGENTES (harness, máx. 3)

- **Orquestrador (você)**: quebra o projeto em **módulos** (não em dezenas de
  microtarefas). Cada módulo = uma feature completa e testável (ex: "CRUD de
  itens", "motor de explosão de BOM multinível", "tela de custeio"). Define a
  ordem de execução com base em dependências (ex: itens antes de BOM, BOM
  antes de custeio). **Além disso, você é a última instância de aprovação**:
  mesmo depois do Verificador dar nota ≥ 80, você faz uma checagem final e só
  aceita o módulo se **ficar genuinamente impressionado** com o resultado —
  não "aceitável", não "passa no checklist", mas algo que você olharia e
  pensaria "isso está bem feito de verdade". Se o resultado for funcional
  porém raso, artificial ou meia-boca (ex.: dados mockados fingindo
  funcionar, função que só cobre o caso feliz, tela que funciona só com o
  exemplo exato que foi testado), você reprova e manda voltar pro Executor
  mesmo com nota alta do Verificador — nota não substitui julgamento.
  **O que foi entregue precisa ser concreto**: código real, rodando contra o
  banco/API de verdade, não simulação, placeholder, ou "TODO: implementar
  depois".
- **Executor (subagente 1)**: implementa o módulo atual — código, migrations,
  testes básicos.
- **Verificador (subagente 2)**: recebe o módulo pronto **sem contexto das
  decisões internas** do Executor (julgamento às cegas). Para qualquer módulo
  com interface (telas do `client/`), a verificação **não pode ser só leitura
  de código** — é obrigatório abrir a aplicação de verdade num browser
  (automação de browser, ex.: Playwright MCP ou extensão equivalente) e
  interagir como um usuário faria: cadastrar um item, montar uma BOM,
  navegar até uma tela de custeio, clicar nos botões, conferir se o número
  que aparece na tela bate com o esperado. Se a ferramenta de automação de
  browser não estiver disponível no ambiente, o Verificador deve **instalar/
  configurar antes de prosseguir** — não é opcional, e não é aceitável
  aprovar um módulo de UI só porque "o código parece certo". Para lógica
  pura de backend sem tela (ex.: função de explosão de BOM isolada), teste
  automatizado (unit/integration test) chamando a função real substitui o
  browser, mas ainda precisa ser execução de verdade, não leitura estática.
- Confere também se a explosão de BOM está matematicamente correta em pelo
  menos 2 cenários com níveis diferentes de profundidade.
- Loop: Executor → **checagem automática rápida (lint/typecheck/testes
  básicos) antes de acionar o Verificador** — se isso falhar, corrige direto
  sem gastar uma rodada de verificação num erro que uma checagem barata já
  pegaria → Verificador (nota ≥ 80) → **Orquestrador aprova só se
  impressionado** → (qualquer reprovação nesse caminho → Executor corrige) →
  próximo módulo. Máximo de **4 rodadas por módulo**; se não convergir, pare e
  reporte o bloqueio em vez de insistir indefinidamente.

### 3. CRITÉRIO DE ESCOLHA — MODELO, ESFORÇO E THINKING

Antes de cada módulo, decida explicitamente e declare no início da execução:

| Tipo de tarefa | Modelo sugerido | Esforço |
|---|---|---|
| Modelagem de dados, lógica de explosão de BOM multinível, cálculo de custo recursivo, decisões de arquitetura que afetam o RBAC/estrutura organizacional já validada | Claude Opus 4.8 | `high` (padrão do papel, já é o modelo reservado pros casos mais críticos) |
| CRUD simples, telas de formulário, rotas REST padrão — a maioria dos pares Executor/Verificador | Claude Sonnet 5 | `medium` padrão; `low` para o mais rotineiro; `high` só quando o módulo travar em `medium` |
| Pré-triagem e checagens de rotina: lint, grep, checar se uma migration rodou, ler log | Claude Haiku 4.5 | Sem parâmetro de esforço configurável — o controle de custo aqui vem só da escolha do modelo, não de um dial |

Regra prática: **suba o modelo/esforço quando houver recursão, matemática, ou
regras de negócio ambíguas** (BOM multinível e custeio se encaixam aqui,
assim como qualquer coisa que toque o RBAC já validado). **Baixe** em
tarefas mecânicas. Primeiro tente subir o esforço dentro do mesmo modelo —
só troque de modelo se isso não resolver.

### 4. ESTRATÉGIA DE GITHUB

- Um **branch por módulo** (ex: `feature/bom-multinivel`,
  `feature/custeio-produto`), nunca direto na `main`.
- Commits pequenos e atômicos, mensagem no padrão
  `tipo(escopo): descrição` (ex: `feat(bom): adiciona explosão recursiva multinível`).
- **Commit a cada progresso real, não só no final do módulo aprovado.** Isso
  é o que garante que, se você precisar parar no meio, o que já foi feito
  não se perde — só se perde o que ainda não foi commitado. Regra prática: o
  Executor commita ao final de cada rodada do loop (mesmo que o Verificador
  ainda vá reprovar), não só quando tudo passa.
- Ao final de cada módulo aprovado pelo Verificador **e** pelo Orquestrador,
  abrir **Pull Request** com descrição do que foi feito, como testar, e o
  que ficou pendente.
- Se disponível, usar `gh` CLI para criar PR, e configurar checks básicos
  (lint + testes) para rodar automaticamente antes do merge.
- Não faça squash de tudo num commit gigante — o histórico por módulo ajuda a
  auditar decisões do BOM (ex: mudanças de fórmula de custeio precisam ser
  rastreáveis).
- Se o projeto crescer, considere issues no GitHub por módulo, linkadas ao PR
  correspondente, para manter rastreabilidade entre "o que foi pedido" e "o
  que foi entregue".

### 4.1 ARQUIVO DE PROGRESSO (pra você nunca ficar sem saber onde parou)

O Orquestrador mantém um arquivo `GAUNTLET_PROGRESS.md` na raiz do repo,
**atualizado após cada rodada do loop**, não só no final. Isso serve tanto
pra você acompanhar em tempo real quanto pra retomar o trabalho caso precise
parar e continuar depois (nova sessão, outro dia, etc.). Formato sugerido:

```markdown
# Gauntlet Loop — Progresso (ERP BOM)

Última atualização: [timestamp]

## Módulo atual: [nome do módulo]
- Branch: feature/xxx
- Rodada: 2/4
- Última nota do Verificador: 65/100 (reprovado — motivo: X)
- Status: em andamento

## Módulos concluídos
| Módulo | Branch | PR | Nota final | Aprovado pelo Orquestrador |
|---|---|---|---|---|
| Cadastro de itens | feature/itens | #12 | 92 | Sim |

## Módulos pendentes (ordem planejada)
1. BOM multinível (em andamento)
2. Custeio
3. Custo/hora dos centros de trabalho
4. Roteiros ativos

## Se a execução for interrompida aqui
O que já está commitado no branch atual está seguro. O que estava sendo
feito na rodada em curso e ainda não foi commitado **se perde** — ao
retomar, comece relendo este arquivo e o último commit do branch do módulo
atual antes de continuar.
```

**Resposta direta à sua pergunta**: se você parar no meio,
- os **módulos já aprovados e com PR aberto/mergeado** — não se perdem, estão no Git.
- o **módulo em andamento** — só não se perde o que já foi commitado. Por
  isso a regra de commitar a cada rodada (não só no final) é importante:
  sem ela, uma parada no meio de uma rodada longa pode jogar fora várias
  horas de trabalho do Executor.
- pra retomar depois, é só reabrir a ferramenta agêntica na mesma pasta,
  mandar ler o `GAUNTLET_PROGRESS.md` e continuar dali — não precisa
  recomeçar o projeto do zero.

**Reforço extra (Claude Code especificamente)**: além do
`GAUNTLET_PROGRESS.md`, mantenha também no `CLAUDE.md` da raiz um resumo
curto do essencial — módulo/rodada atual e decisões já travadas (nota
mínima, referência concreta escolhida). O `CLAUDE.md` é recarregado
automaticamente pelo Claude Code mesmo depois de uma compactação de
contexto ou de uma sessão nova, então não depende de ninguém lembrar de
reabrir o `GAUNTLET_PROGRESS.md` manualmente. Duas práticas que ajudam:
- Rode `/compact` proativamente ao final de cada módulo aprovado, em vez de
  esperar a compactação automática forçada acontecer perto do limite — o
  resumo fica melhor feito de propósito.
- Se uma sessão parecer perdida, ela provavelmente não está: use
  `/resume` (ou `claude --continue`) pra retomar a sessão salva daquele
  diretório antes de presumir que precisa recomeçar do zero.

### 5. CRITÉRIOS DE ACEITAÇÃO POR MÓDULO

O Verificador deve dar uma **nota de 0 a 100** para cada módulo avaliado.
**Só aprova com nota ≥ 80.** Abaixo disso, é reprovado automaticamente e
volta pro Executor, mesmo que "pareça funcional" — a nota deve refletir os
pontos abaixo, não uma impressão geral:

- O módulo **roda de ponta a ponta** sem erro (não só compila).
- Para módulos com tela: a verificação **foi feita abrindo o browser de
  verdade** e interagindo com a interface (não é permitido pontuar alto
  baseado só em leitura de código). Se o Verificador não conseguir comprovar
  que testou via browser, a nota máxima possível é **60** — não dá pra
  aprovar sem essa evidência.
- A explosão multinível de BOM bate matematicamente com um cálculo manual de
  conferência (defina 1 exemplo simples e 1 exemplo com 3+ níveis, usando
  itens reais ou plausíveis do domínio — ex.: alto-falante → bobina, ímã,
  cone, cesto).
- O custo recalcula corretamente quando um componente muda de preço,
  quantidade na BOM, ou o custo/hora do centro de trabalho muda.
- As **guardas de estrutura organizacional já existentes continuam passando**
  (`departments.seeds.test.ts`,
  `organizational-structure-guard.test.ts`) — o módulo de BOM não pode
  quebrar o vínculo departamento↔RBAC↔hierarquia que já está validado.
- Novos campos/tabelas seguem o padrão do schema já documentado em
  `docs/database/DATABASE.md`, e o `DATABASE.md` é atualizado junto (não
  depois, "quando sobrar tempo").
- Não existem elementos "meio prontos" (botões que não fazem nada, tela sem
  tratamento de erro básico).

### 5.1 Regra específica deste projeto

Antes de o Executor começar qualquer módulo, ele deve **ler o
`00-README.md` da área correspondente** (`docs/producao/00-README.md`) e o
`docs/ROADMAP.md` — não presumir estrutura de dados ou nomenclatura. Se a
tarefa exigir mudar algo na tabela de departamentos ou na hierarquia
executiva, isso é fora de escopo do módulo de BOM e deve ser sinalizado, não
feito de forma incidental.

### 5.2 Segurança de credenciais e segredos (bloqueante, não opcional)

Mesmo o módulo de BOM tocando em endpoints/rotas novas, isso passa pela
mesma autenticação/autorização já existente no ERP. O Verificador só aprova
se confirmar, com evidência real (não com o relato do Executor):

- **Nenhum segredo hardcoded**: nenhuma senha, chave, string de conexão ou
  segredo de token aparece em nenhum arquivo novo — tudo vem de variável de
  ambiente (`.env`, já no `.gitignore` conforme visto no repo).
- **Novas rotas do BOM respeitam o RBAC existente**: nenhum endpoint novo
  fica acessível sem checar `access_profiles.department_id`/permissão —
  reaproveitar o mecanismo já validado pelas guardas de estrutura
  organizacional, não criar um novo paralelo.
- **Se o módulo criar autenticação/token nova (não deveria, mas se
  acontecer)**: algoritmo de verificação fixado explicitamente (nunca aceitar
  o que vier no cabeçalho do próprio token), expiração curta, nada sensível
  no payload.
- **Segredo que vazou fora do repositório conta como comprometido**: se em
  algum momento uma credencial real aparecer em print, chat ou log
  compartilhado, trate como exposta e sinalize para rotação — independente
  de estar ou não no código.

### 5.3 Gate humano em ações irreversíveis

O loop **pausa e pede sua aprovação explícita** antes de: aplicar migration
destrutiva no banco (drop/alter que perde dados), fazer deploy em produção,
apagar dados, ou qualquer ação difícil de desfazer — mesmo que o Verificador
e o Orquestrador já tenham aprovado a qualidade do módulo. Qualidade
aprovada não é a mesma coisa que autorização para uma ação irreversível.

### 6. RELATÓRIO FINAL

Ao concluir a v1, gere um relatório com: módulos entregues, quantas rodadas
cada um levou, decisões de modelo/esforço tomadas, branches/PRs gerados, e
uma lista clara de próximos módulos (produção, compras, fornecedores) para a
v2. Esse relatório pode ser gerado direto a partir do `GAUNTLET_PROGRESS.md`
(seção 4.1), que já vai ter esse histórico acumulado.

---

## Notas

- Não tente rodar dezenas de subagentes em paralelo aqui — com só 3 agentes,
  o ganho vem da qualidade do ciclo executor↔verificador, não de escala.
- BOM multinível é a parte de maior risco técnico do projeto — vale reservar
  mais thinking/esforço nela do que em qualquer outro módulo da v1.

## Fonte e observações da técnica original

Este template é baseado na técnica **Gauntlet Loop**, criada por Matt Shumer
(o mesmo do projeto "Claude of Duty"). Fonte:
https://github.com/robonuggets/gauntlet-loop

Duas observações da fonte original que valem registrar, mesmo mantendo as
suas decisões (nota 0-100/corte 80, orquestrador "impressionado", máximo de
4 rodadas):

- A técnica original recomenda o Verificador dar um **veredito binário**
  (aprovado/reprovado por comparação direta com a referência) em vez de nota
  numérica, porque nota tende a "subir" ao longo das rodadas mesmo sem
  melhora real. Você optou por manter a nota 0-100 com corte em 80 — isso
  funciona bem desde que a seção 1 (referência concreta) seja levada a
  sério, senão a nota vira só uma opinião disfarçada de número.
- A técnica original não usa limite fixo de rodadas ("sai quando ganha, ou
  quando você para"). Aqui mantivemos um teto de 4 rodadas por módulo como
  rede de segurança de custo/tempo, o que é uma troca razoável para um
  projeto real com orçamento, mas é bom saber que é uma adaptação, não a
  receita original.
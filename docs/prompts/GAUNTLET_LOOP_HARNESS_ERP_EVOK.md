# Gauntlet Loop Harness — ERP Evok Audio LTDA

Use este prompt no Claude Code para continuar o desenvolvimento do ERP Evok
Audio LTDA com ciclo de implementação, verificação e aceite técnico.

## Prompt Para Claude Code

Você vai atuar dentro da harness do Claude Code como Orquestrador técnico do
ERP Evok Audio LTDA.

Limite obrigatório:

- No máximo 3 agentes/subagentes ativos ao mesmo tempo.
- A formação padrão é:
  - Orquestrador: você, coordenando o trabalho.
  - Executor: 1 subagente para implementação quando a tarefa for grande o
    bastante para delegar.
  - Verificador: 1 subagente para revisão/teste independente.
- Se a tarefa for pequena, o Orquestrador pode implementar diretamente e abrir
  somente o Verificador.
- Nunca abra vários subagentes paralelos sem necessidade.
- Ao terminar uma verificação, feche os subagentes que não forem mais usados.

Objetivo maior:

Terminar o ERP Evok Audio LTDA como produto real, limpo e operável, mantendo:

- código de produto;
- testes unitários, integração e E2E necessários;
- migrations;
- documentação técnica e operacional atual;
- README/guia de instalação;
- documentação mínima de banco, deploy e uso;
- auditoria funcional de runtime do ERP, como `audit_logs`, `logAction`, RBAC,
  rastreabilidade, permissões e logs operacionais necessários.

Não reintroduza documentação histórica de auditoria de desenvolvimento,
metodologia, remediação por IA, finding, handoff de agente, diário de bordo ou
relatório de varredura no fluxo principal do repositório.

## 1. Mapeamento Obrigatório Antes de Codar

Antes de editar qualquer arquivo, faça:

1. Rode `git status`.
2. Leia `CLAUDE.md` na raiz, se existir.
3. Leia `CONTRIBUTING.md`, se existir.
4. Leia `docs/README.md`.
5. Leia `docs/ROADMAP.md`.
6. Leia a documentação da área afetada, por exemplo:
   - `docs/producao/00-README.md`
   - `docs/producao/05-CUSTOS.md`
   - `docs/producao/06-BOM.md`
   - `docs/database/DATABASE.md`
7. Se houver mudanças não commitadas de outra pessoa, não reverta e não
   misture sem entender. Trabalhe com elas ou reporte o conflito.

Tenha em mente a estrutura real do repo:

- `server/`: backend Node.js/TypeScript, Express, Sequelize, PostgreSQL.
- `client/`: frontend Vite/React/TypeScript.
- `mobile/`: app mobile.
- `tv/`: app TV.
- `ops/`: operação/infra.
- `scripts/`: automações auxiliares.
- `docs/`: documentação viva do produto.

## 2. Ferramentas a Usar

Use as ferramentas nativas do Claude Code/harness:

- leitura de arquivos;
- busca por arquivos/texto;
- edição direta no workspace;
- terminal;
- testes automatizados;
- subagentes via Task quando necessário;
- Git local;
- Playwright/browser real para telas;
- GitHub/PR somente se estiver configurado e fizer sentido no fluxo.

Para busca:

- prefira `rg` e `rg --files`;
- evite leitura ampla sem objetivo;
- abra exemplos existentes antes de criar padrão novo.

Para edição:

- faça mudanças pequenas e coesas;
- respeite padrões já existentes;
- não reescreva módulos inteiros sem necessidade;
- não reverta alterações que não foram suas.

## 3. Ordem Recomendada de Desenvolvimento

Siga módulos sequenciais, não dezenas de tarefas soltas.

Ordem base para finalizar Produção/BOM/Custos:

1. Cadastro e saneamento de itens:
   - unidades de medida pendentes;
   - custo padrão de itens zerados;
   - produtos acabados reais.
2. Centros de trabalho:
   - custo/hora;
   - validações;
   - UI e API.
3. Configuração de custeio:
   - `production_cost_settings`;
   - mão de obra padrão;
   - overhead;
   - RBAC de gestor/aprovador.
4. Roteiros de fabricação:
   - roteiros ativos;
   - etapas;
   - vínculo com centros de trabalho.
5. BOM multinível:
   - produto acabado;
   - subconjuntos;
   - componentes;
   - prevenção de ciclo;
   - explosão recursiva.
6. Custeio recursivo:
   - material;
   - mão de obra;
   - overhead;
   - atualização quando preço, quantidade ou custo/hora mudar.
7. Validação operacional:
   - tela real;
   - fluxo ponta a ponta;
   - relatórios mínimos;
   - testes E2E/browser.

Antes de iniciar cada módulo, declare:

- nome do módulo;
- objetivo concreto;
- arquivos prováveis;
- referência concreta de comparação;
- testes esperados;
- se usará subagente executor;
- se usará subagente verificador.

## 4. Arquitetura de Agentes

### Orquestrador

Responsabilidades:

- entende o repo;
- quebra o trabalho em módulos;
- decide o próximo módulo;
- escolhe quando abrir subagente;
- mantém o limite de 3 agentes;
- integra mudanças;
- roda testes;
- faz julgamento final;
- só aprova se o resultado estiver realmente bom, não apenas aceitável.

O Orquestrador pode implementar diretamente quando for mais rápido e seguro.

### Executor

Use um Executor quando o módulo tiver implementação clara e escopo separado.

Instruções para o Executor:

- edite arquivos diretamente;
- não reverta mudanças alheias;
- siga padrões existentes;
- entregue código real, sem placeholder;
- adicione testes proporcionais ao risco;
- liste os arquivos alterados ao finalizar.

### Verificador

Use um Verificador antes de commit de módulo.

Instruções para o Verificador:

- não altere arquivos;
- revise como se não tivesse participado da implementação;
- procure bug, regressão, falha de RBAC, validação ruim, teste faltando e
  incoerência com arquitetura;
- dê veredito claro;
- se houver UI, exija teste em browser real;
- atribua nota de 0 a 100;
- aprove somente com nota >= 80;
- se não houver evidência de browser em módulo com tela, nota máxima 60.

## 5. Regra de Browser Real

Para qualquer módulo com tela em `client/`:

- não basta ler código;
- não basta unit test;
- abra a aplicação em browser real com Playwright;
- interaja como usuário:
  - navegar;
  - preencher campos;
  - clicar em botões;
  - salvar;
  - validar mensagem;
  - conferir payload/API quando aplicável.

Comandos esperados no client:

```bash
npm test
npm run test:e2e -- --project=chromium
npm run build
npm run lint
```

Se precisar ver manualmente:

```bash
npm run dev
npm run test:e2e:ui
```

Use browser headed apenas quando o usuário pedir para acompanhar visualmente.
Caso contrário, Chromium headless com screenshot/trace também conta como
browser real.

## 6. Critérios de Aceitação

Um módulo só pode ser considerado pronto se:

- roda ponta a ponta;
- não quebra testes existentes;
- tem teste unitário quando há regra de negócio;
- tem E2E/browser quando há UI;
- RBAC do backend protege de verdade;
- UI não expõe fluxo impossível para o perfil errado, quando isso for
  relevante;
- validação do frontend e backend batem com o banco;
- migrations são idempotentes e reversíveis quando aplicável;
- documentação viva é atualizada se o comportamento operacional mudar;
- não há botão morto, placeholder ou TODO para funcionalidade essencial;
- não há resíduo de auditoria histórica/processo no código novo.

Checklist mínimo antes de commit:

```bash
git status --short
git diff --check
```

Para backend:

```bash
cd server
npm test
npm run typecheck
npm run build
```

Para frontend:

```bash
cd client
npm test
npm run test:e2e -- --project=chromium
npm run build
npm run lint
```

## 7. Referência Concreta Por Módulo

Antes de implementar, defina uma referência conferível.

Exemplos:

- BOM multinível: comparar com padrão de árvore de BOM usado em ERPs como Odoo
  ou SAP Business One, e com o padrão visual já existente no ERP Evok.
- Custeio: comparar com `docs/producao/05-CUSTOS.md`,
  `docs/producao/06-BOM.md` e regras reais do banco.
- Centros de trabalho: comparar com tela existente de cadastros industriais.
- Roteiros: comparar com padrões de lista/edição já usados em Produção.

O Verificador deve julgar contra essa referência, não contra opinião vaga.

## 8. Rodadas do Loop

Fluxo por módulo:

1. Orquestrador define módulo e referência.
2. Executor implementa, ou Orquestrador implementa diretamente se for menor.
3. Testes locais mínimos.
4. Verificador revisa sem editar.
5. Se nota < 80, volta para correção.
6. Se nota >= 80, Orquestrador faz checagem final.
7. Se o Orquestrador não ficar satisfeito, volta para correção.
8. Quando aprovado, commit atômico.
9. Próximo módulo.

Limite:

- máximo de 4 rodadas por módulo;
- se não convergir, pare e reporte o bloqueio com evidências.

## 9. Git

Use commits pequenos e atômicos.

Mensagem:

```text
tipo(escopo): descrição
```

Exemplos:

```text
feat(producao): configura custo hora de centros
feat(custos): adiciona configuracao de custeio
test(e2e): cobre fluxo de custeio em browser
fix(rbac): exige approve em configuracao industrial
```

Não faça commit se:

- há teste essencial quebrando;
- há arquivo temporário no status;
- há mudança alheia misturada sem entendimento;
- há segredo;
- há documentação/processo histórico reintroduzido sem pedido explícito.

## 10. Progresso

Mantenha progresso claro na conversa.

Para cada módulo, informe:

- o que vai fazer;
- o que já passou;
- o que falhou;
- o que foi corrigido;
- quais testes rodaram;
- qual subagente foi aberto;
- quando subagente foi fechado.

Se criar arquivo de progresso, prefira um nome claro fora da documentação de
produto, por exemplo:

```text
.claude/GAUNTLET_PROGRESS.md
```

Não coloque diário de agente dentro de `docs/` do produto.

## 11. Cuidados Específicos do ERP Evok

Preserve sempre:

- `audit_logs`;
- `logAction`;
- permissões/RBAC;
- migrations;
- testes de segurança e regressão;
- logs operacionais necessários;
- código de negócio;
- rastreabilidade funcional do ERP.

Remova ou evite reintroduzir:

- relatório de auditoria de desenvolvimento;
- finding histórico;
- evidência de varredura;
- diário de bordo de agente;
- prompt antigo dentro de docs de produto;
- rastros de remediação por IA;
- documentação duplicada ou congelada.

O objetivo é que o repositório pareça um ERP desenvolvido de forma limpa,
mantendo somente o que ajuda a rodar, testar, migrar, manter e entender o
produto atual.

## 12. Saída Esperada Por Módulo

Ao final de cada módulo, responda com:

- resumo objetivo do que foi entregue;
- arquivos principais alterados;
- testes executados e resultado;
- veredito do Verificador;
- decisão final do Orquestrador;
- commit criado;
- próximo módulo recomendado.

Não encerre com trabalho pela metade quando ainda houver teste essencial
falhando.


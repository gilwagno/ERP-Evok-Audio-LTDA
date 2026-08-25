# Pesquisa de Referencia - BOM

Data da pesquisa: 2026-08-25

Este documento consolida referencias externas sobre BOM (Bill of Materials)
para orientar evolucoes futuras do modulo industrial do ERP Evok Audio. O
objetivo e separar consenso de mercado de opiniao isolada, mantendo uma base
limpa para consultas posteriores.

## Metodo

Foram feitas duas rodadas de busca sobre BOM em fontes confiaveis. A segunda
rodada nao reutilizou os mesmos sites da primeira. Depois, houve uma rodada
complementar para EBOM, MBOM e SBOM, porque esses termos se parecem mas
resolvem problemas diferentes. O criterio de verdade usado foi considerar como
confiavel o ponto repetido por fontes independentes, especialmente documentacao
oficial de ERP/MRP, PLM e seguranca de software.

## Rodada 1

Fontes consultadas:

| Fonte | Site | Foco |
| --- | --- | --- |
| NetSuite | `netsuite.com` | Conceito geral, hierarquia, uso em ERP, custos e planejamento |
| Odoo | `odoo.com` | BOM em manufatura/MRP, componentes e quantidades para produzir ou reparar |
| MRPeasy | `mrpeasy.com` | BOM por unidade, multiplicacao pela quantidade da ordem, multinivel e phantom BOM |
| Prometheus Group | `prometheusgroup.com` | BOM como documento estruturado para fabricacao, manutencao e qualidade |

Links:

- https://www.netsuite.com/portal/resource/articles/erp/bill-of-materials-bom.shtml
- https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html
- https://www.mrpeasy.com/blog/bill-of-materials/
- https://www.prometheusgroup.com/learning-center/what-is-a-bill-of-materials-bom

## Rodada 2

Fontes consultadas:

| Fonte | Site | Foco |
| --- | --- | --- |
| SAP Learning | `learning.sap.com` | BOM como dado mestre para materiais, producao e shop floor |
| Microsoft Dynamics 365 Supply Chain | `learn.microsoft.com` | BOM, versoes, linhas, relacionamento com roteiros e custo estimado |
| Oracle E-Business Suite | `docs.oracle.com` | Tipos de BOM, componentes obrigatorios, quantidades e controle de WIP/MRP |
| Infor | `docs.infor.com` | Estrutura de produto, BOM multinivel, roteiros, itens criticos e site/planta |

Links:

- https://learning.sap.com/courses/exploring-basic-data-for-manufacturing-and-product-management-in-sap-s-4hana/introducing-bills-of-material-boms-
- https://learn.microsoft.com/en-us/dynamics365/supply-chain/production-control/bill-of-material-bom
- https://docs.oracle.com/cd/E18727_01/doc.121/e13688/T272930T275774.htm
- https://docs.infor.com/ln/2023.x/en-us/lnolh/tiolh/tiomtibom.html

## Rodada complementar - EBOM, MBOM e SBOM

Fontes consultadas:

| Fonte | Site | Foco |
| --- | --- | --- |
| Arena Solutions | `arenasolutions.com` | EBOM como estrutura "as-designed" e MBOM como estrutura "as-manufactured" |
| Siemens | `siemens.com` / `blogs.sw.siemens.com` | Relacao PLM entre design, EBOM e MBOM |
| NIST | `nist.gov` / `csrc.nist.gov` | Definicao formal de SBOM para software |
| NTIA | `ntia.gov` | Elementos minimos de SBOM e inventario de componentes de software |
| CISA | `cisa.gov` | SBOM como inventario aninhado para seguranca da cadeia de software |
| IBM | `ibm.com` | SBOM em formato processavel por maquina para rastrear bibliotecas e modulos |

Links:

- https://www.arenasolutions.com/resources/articles/engineering-bom/
- https://www.arenasolutions.com/resources/glossary/manufacturer-bill-of-materials/
- https://www.siemens.com/en-us/technology/manufacturing-bill-of-materials-mbom/
- https://blogs.sw.siemens.com/teamcenter/decouple-your-design-and-ebom/
- https://csrc.nist.gov/glossary/term/sbom
- https://www.nist.gov/itl/executive-order-14028-improving-nations-cybersecurity/software-supply-chain-security-guidance-20
- https://www.ntia.gov/report/2021/minimum-elements-software-bill-materials-sbom
- https://www.cisa.gov/topics/information-communications-technology-supply-chain-security/sbom
- https://www.ibm.com/think/topics/sbom

## Consenso validado

1. BOM e uma estrutura formal de produto.
   Ela registra o produto pai e os componentes, materias-primas,
   subconjuntos ou ingredientes necessarios para produzir, montar, reparar ou
   manter o item.

2. Quantidade e unidade sao obrigatorias.
   Toda linha de BOM precisa indicar quanto do componente entra em uma unidade
   do produto pai. O MRP multiplica essa necessidade pela quantidade planejada
   ou pela quantidade da ordem de producao.

3. BOM e dado mestre de producao.
   Ela nao deve ser tratada como anotacao livre do cadastro de item. Em ERP
   industrial, a BOM governa planejamento de materiais, consumo de estoque,
   custo industrial e execucao da ordem de producao.

4. BOM pode ser multinivel.
   Um componente pode ser subconjunto com sua propria BOM. A explosao deve
   percorrer a arvore do produto ate chegar aos itens comprados, fabricados ou
   consumidos diretamente.

5. BOM precisa de ciclo de vida.
   Fontes de ERP tratam BOM como estrutura com status, versao/revisao ou
   validade. Isso evita que uma ordem de producao use uma estrutura incompleta
   ou que uma revisao historica seja alterada sem controle.

6. BOM se integra com roteiro.
   A BOM define o que sera consumido; o roteiro define como, onde e em qual
   sequencia o produto sera fabricado. Juntos eles sustentam custo, capacidade,
   planejamento e execucao.

7. BOM alimenta MRP.
   O MRP depende de demanda, estoque, lead time, parametros de planejamento e
   BOM correta. Uma BOM incompleta ou divergente distorce compras, producao e
   disponibilidade.

8. BOM suporta tipos especiais, mas com regra clara.
   Fontes citam BOM padrao, engenharia, manufatura, vendas, planejamento,
   configuravel, kit e phantom. O ERP Evok deve habilitar apenas os tipos que
   tenham utilidade operacional real para a empresa.

## Distincao entre BOM, EBOM, MBOM e SBOM

### BOM

BOM e o termo guarda-chuva. No ERP industrial, ele normalmente representa a
estrutura de produto usada para planejamento, compra, estoque, producao e
custo. No Evok Audio, quando falamos "BOM" sem qualificacao, o sentido
operacional deve ser a estrutura produtiva vigente que alimenta OP, MRP,
estoque e custo.

### EBOM

EBOM (Engineering Bill of Materials) e a estrutura do produto como projetado
pela engenharia. Ela nasce de desenho tecnico, CAD, especificacao de engenharia
ou desenvolvimento de produto. Seu foco e representar o produto correto do
ponto de vista tecnico: componentes, subconjuntos, revisoes, documentos e
caracteristicas de projeto.

Para o Evok Audio, EBOM e relevante para engenharia de alto-falantes, desenhos,
prototipos e revisoes tecnicas. Ela nao deve consumir estoque sozinha. Antes de
virar producao real, precisa ser convertida, aprovada ou refletida na BOM de
manufatura usada pelo ERP.

### MBOM

MBOM (Manufacturing Bill of Materials) e a estrutura do produto como fabricado.
Ela adapta a visao da engenharia para o chao de fabrica: sequencia de montagem,
subconjuntos, consumiveis, embalagem, perdas/sucata, materiais de apoio e
relacao com roteiro.

Para o Evok Audio, a BOM que governa OP, MRP, consumo e custo deve se comportar
como MBOM. Se no futuro houver EBOM separada, a regra de passagem deve ser:
engenharia projeta na EBOM; producao/PCP fabrica pela MBOM aprovada.

### SBOM

SBOM, neste documento, significa Software Bill of Materials. Em outros
contextos, a sigla tambem pode aparecer como Service BOM ou Sales BOM; por
isso, documentos do ERP devem escrever o nome por extenso na primeira mencao.
Software Bill of Materials nao e estrutura de produto fisico. E o inventario
dos componentes de software usados para construir ou entregar um sistema:
bibliotecas, pacotes, modulos, versoes, fornecedores e relacoes de dependencia.

Para o Evok Audio, SBOM pertence a seguranca e operacao do proprio ERP, nao ao
modulo industrial de BOM. Exemplos de uso: listar dependencias `npm`, rastrear
vulnerabilidades, controlar licencas e apoiar auditoria de supply chain de
software. SBOM nao deve entrar em `bill_of_materials` nem ser confundido com a
estrutura de alto-falantes.

## Regra pratica para nao misturar conceitos

| Conceito | Pergunta que responde | Dono natural | Uso no Evok |
| --- | --- | --- | --- |
| BOM/MBOM | Do que o produto sera fabricado e como isso sera consumido na producao? | Engenharia + PCP + Producao | OP, MRP, estoque, custo e roteiro |
| EBOM | Como o produto foi projetado tecnicamente? | Engenharia do Produto | Desenhos, revisoes, prototipos e liberacao tecnica |
| SBOM | Quais componentes de software formam o sistema? | TI/DevSecOps | Seguranca de dependencias, licencas e vulnerabilidades |

## Matriz operacional por tipo

| Tipo | Alimenta MRP? | Baixa estoque? | Calcula custo? | Relacao com roteiro |
| --- | --- | --- | --- | --- |
| EBOM | Nao diretamente | Nao | Estimativa tecnica, se houver regra | Pode originar roteiro, mas nao o substitui |
| MBOM/BOM operacional | Sim | Sim, via OP ou rotina de consumo | Sim | Deve estar vinculada ao roteiro quando houver operacoes |
| Software Bill of Materials | Nao | Nao | Nao para produto fisico | Nenhuma relacao com roteiro fabril |

## Transicao recomendada EBOM para MBOM

Quando a engenharia criar uma EBOM separada no futuro, ela deve passar por uma
liberacao formal antes de afetar producao. A passagem recomendada e:

1. Engenharia cria ou revisa EBOM com desenhos, especificacoes e componentes.
2. Engenharia/PCP converte a EBOM em MBOM, ajustando consumiveis, embalagem,
   perdas, subconjuntos e relacao com roteiro.
3. A MBOM recebe revisao, status, data de vigencia e aprovacao operacional.
4. MRP, OP, consumo e custo leem somente a MBOM/BOM operacional vigente.
5. OP aberta deve manter a revisao de BOM usada no seu proprio fluxo, para
   evitar que mudanca de engenharia altere consumo historico.

## Aplicacao no ERP Evok Audio

### O que deve ser preservado

- `bill_of_materials` e `bill_of_material_items` como fonte principal da
  estrutura produtiva.
- `products` como cadastro de produto acabado, semiacabado ou componente.
- `items` como item mestre usado por estoque, compras, MRP e rastreabilidade
  operacional.
- Revisao/status de BOM como controle de engenharia e producao.
- Explosao de BOM com quantidade variavel.
- Testes de regressao para MRP, OP, estoque e custos.

### Diretrizes para novas evolucoes

- A tela de BOM deve ser a tela principal de estrutura de produto industrial.
- O Item Mestre pode exibir relacao com BOM, mas nao deve recriar uma segunda
  estrutura paralela de produto.
- Criar ou editar BOM deve validar produto pai, componentes, unidade, quantidade
  positiva, status permitido e ausencia de ciclo.
- A explosao deve aceitar quantidade de referencia e retornar necessidade total
  por componente.
- O MRP deve ler a estrutura vigente, ativa/certificada, e nunca uma estrutura
  historica ou incompleta.
- Uma OP deve registrar ou resolver de forma deterministica qual revisao de BOM
  foi usada para consumo e custo.
- Roteiro e BOM devem ficar vinculados no fluxo operacional, mas sem misturar
  suas responsabilidades.
- Phantom BOM ou kit so deve entrar se houver necessidade real de modelar
  subconjunto que nao vira estoque proprio.

## Criterios de decisao para produto

Use esta pesquisa como referencia quando aparecer duvida sobre BOM:

- Se a informacao define componentes e quantidades de um produto, pertence ao
  modulo BOM.
- Se a informacao define saldo, lote, movimentacao ou disponibilidade, pertence
  ao estoque.
- Se a informacao define operacao, maquina, sequencia ou tempo, pertence ao
  roteiro.
- Se a informacao define demanda futura e suprimento necessario, pertence ao
  MRP, consumindo a BOM como entrada.
- Se a informacao e apenas descricao comercial do produto, pertence ao cadastro
  de produto, nao a BOM.

## Pontos para backlog

- [x] Revisar a tela de BOM para deixar busca, filtros, revisao, status e
  explosao por quantidade visiveis no fluxo principal (commit
  `fix(bom): alinha estrutura ao item mestre`).
- [x] Garantir que Item Mestre nao ofereca cadastro paralelo de estrutura
  (mesmo commit acima — `StructureSection` do Item Mestre virou link para
  `/production/bom`).
- [x] Amarrar OP a revisao de BOM usada no momento correto do fluxo produtivo
  (commit `fix(bom): pina a revisao de BOM usada na OP...` —
  `production_orders.bom_id`, migration `20260825-000053`).
- [x] Adicionar ou manter testes E2E/browser cobrindo criacao, busca, explosao e
  validacao de BOM (busca/explosao ja existiam; criacao clicando em cada
  botao — incluindo Adicionar/Remover componente e submit vazio — adicionada
  em `tests/e2e/bom.spec.ts`, commit `fix(bom): mostra custo/estoque na
  explosao e corrige erro de validacao invisivel`).
- [x] Documentar no manual operacional quando usar BOM normal, subconjunto e
  eventual phantom BOM (secao "Quando usar BOM normal, subconjunto estocavel
  ou phantom" em `06-BOM.md`).

Achados adicionais descobertos ao trabalhar este backlog (fora do escopo
original da pesquisa, registrados para nao se perderem):

- O dialogo de explosao descartava `total_cost`/`unit_cost`/`stock_available`
  ja calculados pela API — corrigido junto com a validacao invisivel acima.
- O formulario de criacao nunca expunha `scrap_percentage` (perda tecnica),
  campo que o backend ja aceita e usa no calculo de necessidade liquida —
  toda BOM cadastrada pela tela nascia com perda 0% (commit `feat(bom):
  expoe perda percentual...`).
- Campos que o backend aceita e a UI ainda nao expoe, deixados fora de
  escopo por impacto menor que scrap_percentage: `is_critical`,
  `alternative_product_id`, `notes` por item de BOM. Candidatos a um proximo
  ciclo, nao esquecidos.

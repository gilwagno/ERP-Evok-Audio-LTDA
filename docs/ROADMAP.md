# Roadmap Operacional

Este arquivo consolida pendencias reais do ERP Evok Audio que continuam uteis
para produto, implantacao e operacao. Ele substitui registros historicos como
ponto simples de consulta do que ainda precisa de decisao,
cadastro, infraestrutura ou evolucao funcional.

## Cadastro inicial

- Conferir os insumos marcados na carga inicial, incluindo bobinas com
  identificacao suspeita.
- Corrigir unidades de medida de insumos como cola e cordoalha.
- Preencher custo padrao dos itens ainda zerados.
- Definir NCM/CEST dos itens com apoio contabil/fiscal.
- Cadastrar produtos acabados reais.
- Montar BOMs de produtos acabados e subconjuntos.
- Realizar inventario fisico de abertura.

## Producao e custos

- Configurar custo/hora dos centros de trabalho.
- Cadastrar roteiros ativos para os produtos que serao produzidos.
- Criar interface ou rotina operacional para `production_cost_settings`.
- Avaliar data de entrega prometida em vendas para melhorar o plano mestre.

## Infraestrutura de producao

- Definir servidor de producao.
- Exercitar `docker-compose.prod.yml` no ambiente final.
- Configurar reverse proxy, TLS e backups agendados.
- Trocar a credencial de runtime para usuario de menor privilegio.
- Configurar rotacao de logs.

## Funcionalidades futuras

- Completar CNAB com boleto, remessa e retorno.
- Suportar historico multi-NF-e por pedido.
- Gerar arquivos do Bloco K/SPED.
- Automatizar contas a pagar de tributos de importacao.
- Mapear departamento para centro de custo nas rotinas financeiras automaticas.

## Pessoas e aceite

- Criar usuarios reais no dominio corporativo.
- Definir aprovadores reais por area.
- Executar UAT com os departamentos.
- Registrar aceite formal antes do uso em producao.

## Plataformas auxiliares

- Validar os apps mobile e TV em hardware real quando eles entrarem no escopo
  operacional.

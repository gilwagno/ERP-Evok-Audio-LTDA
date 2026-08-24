# Fluxo de Trabalho

`main` e a base integrada do projeto. Ela deve permanecer compilavel e com os testes aplicaveis passando.

## Quando Criar Branch

Crie branch somente para uma mudanca identificada que nao possa ser concluida diretamente em uma unica sessao de revisao:

- `feat/<id-curto>` para funcionalidade;
- `fix/<id-curto>` para correcao de bug;
- `docs/<id-curto>` para documentacao;
- `chore/<id-curto>` para manutencao sem mudanca funcional.

O identificador deve apontar para issue, finding ou tarefa registrada. Uma branch trata uma unidade de trabalho; nao use branches como fila, backup ou diario de sessoes.

## Integracao

1. Atualize a branch a partir de `main`.
2. Execute os testes proporcionais a mudanca.
3. Abra um pull request com problema, mudanca, teste executado e risco residual.
4. Faca merge em `main` somente depois da revisao.
5. Exclua a branch remota e local logo apos o merge.

## Auditoria E Correcao

Finding confirmado recebe um ID e evidencia. A correcao so e considerada integrada quando o commit esta em `main` e o reteste correspondente foi registrado. Evidencia historica fica em artefatos versionados, nao em branches permanentes.

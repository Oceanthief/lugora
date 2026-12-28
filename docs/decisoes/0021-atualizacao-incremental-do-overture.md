# 0021. Atualização incremental do Overture pelo changelog

- **Status:** proposta (Fatia 10, Entrega 2)
- **Data:** 2026-12-23

## Contexto

A seção 10 do documento pede uma atualização mensal da base de lugares que seja incremental, idempotente e registrada, com os registros que o Overture removeu virando sinalização (D2) em vez de sumirem. A carga inicial (`importar_lugares.py`) baixa o snapshot inteiro de Juiz de Fora (19 mil registros) e regrava o que mudou. Desde 2025 o Overture publica, junto com cada release, um **changelog**: para cada registro, se foi adicionado, removido, alterado (e em quais colunas) ou ficou igual em relação à release imediatamente anterior. Três perguntas: de onde vem a diferença, o que fazer com cada tipo de mudança e como o aviso do pipeline convive com os avisos das pessoas.

## Opções consideradas

1. **Baixar o snapshot inteiro todo mês e comparar com o banco:** simples e já quase pronto. Contra: baixa 19 mil registros para achar algumas centenas de mudanças, e um registro que some do snapshot não diz se foi removido ou só mudou de identificador.
2. **Ler o changelog da release:** só as mudanças, já classificadas, com a lista de colunas alteradas. Contra: compara só com a release imediatamente anterior, então pular uma release exige ler dois changelogs ou cair no snapshot; e o Overture mantém só as últimas releases nos buckets públicos.
3. **Changelog, com o snapshot como reserva:** o caminho normal lê o changelog; `--completo` baixa o snapshot e compara com o banco, para pular releases ou recuperar um mês perdido.

## Decisão

Opção 3, no script `pipelines/overture/atualizar_lugares.py`.

**O que cada mudança vira:**

| Changelog | Lugora |
| --- | --- |
| `added` | Entra, com a mesma limpeza (D3) e deduplicação (D4) da carga inicial. Se tem o mesmo nome a até 50 m de um lugar que uma pessoa criou, esse lugar ganha o GERS e sai de "pendente" (D6); se tem o mesmo nome a até 50 m de um lugar da base, os dois viram um só (D4). |
| `removed` | Se um registro novo tem o mesmo nome a até 50 m, é o mesmo lugar com outro GERS: o identificador troca e o antigo fica em `merged_gers_ids`. Senão, vira um aviso "fechou de vez" com `source = 'import'`. Registros já mesclados ou desconhecidos são ignorados. |
| `data_changed` | Só conta se mudou nome, posição, endereço ou categoria. Mudança só em `sources`, telefones ou sites é ignorada: o Lugora não guarda isso. A regravação respeita as correções das pessoas (D3) e não toca no que não mudou. |
| `unchanged` | Ignorado. |

**O aviso do pipeline** é uma linha de `place_flags` sem pessoa (`user_id` nulo, `source = 'import'`), só do tipo "fechou de vez". Ele conta na mesma soma que os avisos das pessoas: quando os avisos pendentes chegam ao parâmetro `place_close_flags` (hoje 2), o lugar sai da busca e os avisos ficam confirmados. O atalho da visita antiga (ADR 0014) depende de quem avisa e continua só em `flag_place`: o pipeline sozinho nunca fecha um lugar. O aviso do pipeline não gera evento `place_flagged`, porque não há pessoa.

**Registro:** cada execução grava uma linha em `overture_imports`, agora com `previous_release`, `source` (`changelog` ou `snapshot`) e `attached` (lugares criados por pessoas que ganharam GERS). Rodar a mesma release duas vezes exige `--forcar` e dá o mesmo resultado.

## Consequências

- O mês normal baixa só as mudanças de Juiz de Fora, em segundos. O `--completo` continua disponível para pular releases.
- A chave primária de `place_flags` deixa de ser `(place_id, user_id, kind)`: a unicidade passa a dois índices, um para os avisos das pessoas e outro, parcial, para os do pipeline.
- A view `private.place_reviews` e o painel de moderação da Fase 2 passam a ver avisos sem pessoa.
- O Overture mantém "só os últimos dois meses de releases" nos buckets públicos; os changelogs ficam mais tempo. Pular mais de dois meses exige o `--completo` com a release mais nova.
- O script roda na máquina local, com a senha do banco só no `.env` do pipeline, como a carga inicial.

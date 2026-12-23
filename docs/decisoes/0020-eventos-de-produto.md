# 0020. Eventos de produto gravados pelo banco

- **Status:** proposta (Fatia 10, Entrega 1)
- **Data:** 2026-12-23

## Contexto

A seção 12 do documento de visão lista 18 eventos a registrar "desde o primeiro dia", e o portão do beta exige que eles estejam sendo gravados. Ao mesmo tempo, a seção 9.1 trata "análises" como finalidade opcional, com consentimento próprio, e a política de privacidade já dizia isso às pessoas. Três perguntas: quem grava o evento, quem pode ler, e o que acontece com quem não aceitou análises.

## Opções consideradas

1. **O app grava, em cada Server Action:** simples de ler no código. Contra: cada caminho novo precisa lembrar de gravar; o cadastro e o pipeline não passam por Server Action; e a API aceitaria eventos inventados, se a tabela fosse gravável.
2. **Um serviço de análises de terceiros:** pronto, com painéis. Contra: dados pessoais saem para outra empresa, uma dependência nova e um consentimento a mais para explicar.
3. **O banco grava, por gatilhos:** o evento nasce junto com a linha que o define (visita, foto, cidade marcada, lugar, aviso, Quero ir, seguir, denúncia, cadastro), em qualquer caminho: app, API direta, função de cadastro ou pipeline. Os três eventos de tela, que o banco não vê (`map_viewed`, `map_shared`, `gallery_viewed`), entram por uma função com privilégio que só aceita esses nomes. Contra: lógica de produto dentro do banco, e um gatilho a mais em nove tabelas.

## Decisão

Opção 3. A tabela `public.events` tem RLS ligado e nenhuma política: a API não lê nem escreve. Gravam só o gatilho `private.record_event` e a função `public.track_event`, as duas com as permissões do dono. A pessoa do evento vem da linha recém-gravada, que o RLS da tabela de origem já garantiu ser dela; o cadastro e o pipeline rodam como dono.

**Consentimento:** o evento só fica ligado à pessoa (`user_id`) se ela aceitou "análises" na hora; sem isso, `user_id` fica vazio e o evento conta só volume. A regra fica numa função só, `private.event_user`. Os eventos ligados à pessoa entram em "Exportar meus dados" e somem com a conta.

**Leitura:** só quem tem o banco. O primeiro agregado é a view `private.weekly_metrics` (cadastros, pessoas ativas, visitas, fotos, lugares criados e seguir, por semana).

## Consequências

- Métricas por pessoa (ativação, retenção) só contam quem aceitou análises. Se poucas pessoas aceitarem, os números ficam frágeis; é um dado da Fase 0 e do beta, não um defeito.
- "Visita completa" hoje é a primeira foto da visita; o comentário entra quando existir.
- `place_verified` e `place_merged` são eventos do sistema, sem pessoa; `invite_sent` e `invite_accepted` esperam a função de convite.
- Um evento novo é uma migração: a lista de nomes fica no `check` da tabela.
- Revisar depois do beta: se os eventos sem pessoa bastarem para as métricas de volume, ou se a política precisar pedir o consentimento de outro jeito.

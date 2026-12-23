# 0019. Perfil público: a regra de visibilidade num lugar só

- **Status:** proposta
- **Data:** 2026-12-22

## Contexto

A Entrega 2 da Fatia 8 mostra o perfil de outra pessoa: números, jeito de viajar e um mapa grosso. A seção 9.3 manda que **um número mostrado a alguém só pode ser calculado com visitas que essa pessoa tem permissão de ver**, e o ADR 0005 manda que os agregados fiquem fora do schema `public` ou passem por funções que aplicam essa regra. Dois limites pesam:

- **A regra "quem pode ver esta visita" vivia só dentro da política de RLS de `visits`.** Uma função de agregados que a repetisse à mão teria duas cópias da mesma regra, que poderiam divergir sem ninguém notar.
- **Os agregados precisam de `is_resident`**, para a parcela de visitas em viagem, e de `show_home_city`, para decidir se a cidade de residência aparece. A API não entrega a primeira a ninguém (ADR 0011), e a segunda só à dona. Uma função com as permissões de quem chama não as alcança.

## Opções consideradas

1. **Repetir a regra dentro da função de agregados:** simples de escrever. Contra: duas fontes da verdade; uma mudança na política (bloqueio, na Fatia 9) teria de ser feita duas vezes.
2. **Views com `security_invoker` e o cálculo no app:** o RLS filtra sozinho. Contra: o app não lê `is_resident` nem `show_home_city`, e teria de puxar todas as visitas visíveis para somar, esbarrando no limite de 1.000 linhas.
3. **Uma função com a regra, chamada pela política e pelos agregados:** a política de `visits` e as funções do perfil público passam a usar o mesmo texto, e um teste confere, visita por visita, que concordam.

## Decisão

**Opção 3.**

- **`private.visit_visible_to_viewer(dona, visibilidade, publicada_em)`** diz se outra pessoa (quem está logado) pode ver uma visita: já publicada, e pública ou "seguidores" com o pedido aceito; e só para quem concluiu o cadastro. Roda com as permissões de quem chama, sem `search_path` próprio, para o Postgres poder embuti-la na consulta (uma função SQL com configuração própria não é embutida). Fica no schema `private`, que a API não expõe; `authenticated` já tinha uso desse schema desde a busca (Fatia 3).
- **A política `visits_select_visible`** vira "é a dona, ou `visit_visible_to_viewer`". O resultado é o mesmo de antes; o teste `15_visits_test` continua passando sem mudança.
- **`profile_summary(@)` e `profile_map(@)`**, com as permissões do dono, somam só as visitas que a função libera para quem chama. Devolvem números, a cidade e o estado (só com `show_home_city`), e uma linha por cidade com o ponto da cidade e os lugares distintos; nunca um lugar, uma data ou uma hora. Sem sessão, sem cadastro concluído ou sem o @, não devolvem linha. Para a própria dona, mostram a visão de uma desconhecida: é o "ver como os outros veem".
- **O mínimo do eixo Onde** vira o parâmetro `profile_axis_min_visits` (10), lido pelo perfil próprio e pelo público.
- **Os @ `completar` e `ja-estive`** passam a ser recusados pelo banco e pelo cadastro: já são endereços do perfil.

## Consequências

- A Fatia 9 (bloquear) muda a regra num lugar só, e o teste de concordância pega qualquer esquecimento.
- Toda política de RLS de `visits` chama uma função por linha. Embutida pelo Postgres, custa o mesmo que a subconsulta de antes.
- O mapa público mostra a cidade onde a pessoa mora como qualquer outra cidade visitada, sem rótulo. A seção 9.3 aceita isso: o que ela proíbe é o detalhe fino (o bairro) e o rótulo de residência.
- Quem segue alguém vê mais números do que uma desconhecida, e a diferença revela que existem visitas "seguidores". É o esperado: a pessoa escolheu mostrá-las a quem segue.

# Lugora · Ideias para depois

Ideias boas que ainda não têm evidência. Elas não entram no roadmap nem no documento de visão (`docs/visao/`) até passarem pela regra de promoção abaixo. O objetivo é proteger o escopo: o maior risco do projeto é não terminar.

No Claude Code, `/ideia descrição` registra uma ideia aqui sem implementar nada.

## Regra de promoção

Uma ideia sai daqui e vai para o roadmap (e, se mudar uma regra de produto, para o documento de visão) quando cumpre as três condições:

1. **Tem evidência:** resultado da Fase 0, dado de uso do app ou pedido espontâneo de mais de um usuário. Opinião de quem teve a ideia não conta.
2. **Tem lugar no plano:** dá para dizer em que fase ela entra e o que sai ou espera para ela caber.
3. **Tem métrica de sucesso definida antes de construir.**

Exceção: correções de risco (privacidade, segurança, dados errados) podem ir direto para o roadmap e o documento.

Se não der para escrever a hipótese de uma ideia, ela ainda não está madura para entrar aqui.

## Resumo

| # | Ideia | Status |
| --- | --- | --- |
| 1 | Registro offline em viagem | Aguardando a Fase 0 |
| 2 | Importar listas salvas do Google Maps | Aguardando a Fase 0 |
| 3 | Territórios e áreas em disputa no mapa de países | Aguardando a Fatia 6 |
| 4 | Editar e excluir uma visita | Aguardando |
| 5 | Editar o perfil (nome, nome de usuário e cidade) | Nome promovido para a Fatia 8; nome de usuário e cidade arquivados |

## Ideias

### 1. Registro offline em viagem

- **Data:** 23/10/2026
- **Ideia:** sem internet, o app guarda um rascunho no aparelho (ponto GPS, foto e nota). Quando a conexão volta, sugere o lugar ("Você esteve no Santiago Lanches?") e a pessoa confirma. Encaixa no princípio "registro rápido agora, completar depois".
- **Hipótese:** em viagem (roaming caro, sinal ruim), registros se perdem porque a busca de lugar precisa de internet, e isso derruba o uso justamente no caso de uso de viagem.
- **Como validar:**
  - Fase 0: na entrevista final, a pergunta "Teve alguma vez que você pensou em registrar e não registrou? O que aconteceu?" (seção 11.5 do documento de visão). Contar quantas respostas citam falta de internet, sem sugerir o motivo: perguntar direto sobre internet induziria a resposta.
  - Fase 1: medir registros iniciados e não concluídos, separando viagem de cidade de residência.
- **Custo e riscos:** é a parte mais difícil de um app web instalável. Exige fila local de envios, sincronização e tratamento de conflitos, e o iPhone limita o armazenamento de apps web.
- **Status:** aguardando a Fase 0.

### 2. Importar listas salvas do Google Maps

- **Data:** 23/10/2026
- **Ideia:** a pessoa exporta as próprias listas e lugares salvos pelo Google Takeout e importa no Lugora, alimentando a lista "Quero ir" e as cidades já visitadas.
- **Hipótese:** quem já mantém listas no Google Maps adota o Lugora mais rápido se não precisar recomeçar do zero. Ataca direto o "checklist" que as pessoas já mantêm (o segundo método da seção 3.1 do documento de visão).
- **Como validar:**
  - Fase 0: na pergunta 3 do roteiro ("Você guarda lugares que quer conhecer? Onde? Pode me mostrar?", seção 11.5), contar quantas pessoas usam o Google Maps para isso e quantos lugares têm salvos.
  - Antes de qualquer código: testar o formato da exportação com 2 ou 3 participantes.
- **Custo e riscos:** o formato da exportação pode mudar sem aviso. Cada item precisa ser casado com a base de lugares (regra D4). Usa só dados que a própria pessoa exportou, sem a API do Google.
- **Status:** aguardando a Fase 0.

### 3. Territórios e áreas em disputa no mapa de países

- **Data:** 03/11/2026
- **Ideia:** decidir como aparecem os territórios que o Overture não trata como país de código ISO. Hong Kong, Macau, Groenlândia, Porto Rico e Saara Ocidental não têm linha própria em `countries`. Outros 21 territórios em disputa têm linha própria, com código `X?` (Kosovo, Gaza, Cisjordânia, Colinas de Golã) e, em alguns casos, nome em chinês, árabe ou hebraico. Opções: importar o tipo `dependency`, agrupar áreas em disputa, traduzir nomes.
- **Hipótese:** quem viaja a um desses lugares espera vê-lo com nome compreensível no próprio mapa. Se ele aparecer dentro de outro país, ou com um nome que a pessoa não consegue ler, ela confia menos no mapa.
- **Como validar:**
  - Na Fatia 6: conferir como cada caso aparece ao marcar uma cidade e pintar o país.
  - Fase 1: contar marcações nesses territórios e pedidos de correção.
- **Custo e riscos:** o custo de importar é baixo; o risco é político. Fronteiras e nomes em disputa pedem uma regra neutra e explícita, para o app não tomar lado sem querer. Não afeta o cadastro, que só usa cidades do Brasil (ADR 0008).
- **Status:** aguardando a Fatia 6.

### 4. Editar e excluir uma visita

- **Data:** 06/11/2026
- **Ideia:** a dona corrige uma visita já salva (nota, data, ocasiões, visibilidade) ou a apaga. A seção 7.1 já permite a edição ("a data original do registro é preservada para as métricas e para a sequência"), mas nenhuma fatia do roadmap tem a tarefa. Desde a Fatia 4, o banco não deixa mudar nem apagar visita pela API, só "publicar agora". Surgiu na Entrega 1 da Fatia 4.
- **Hipótese:** quem erra a nota, a data ou o lugar no registro rápido (P3) deixa a visita errada ou para de confiar no próprio diário, se não puder corrigir. Sem excluir, um registro feito por engano conta para sempre no mapa e nos números.
- **Como validar:**
  - Fase 0: contar quantos participantes pedem para corrigir ou apagar um registro durante o teste concierge.
  - Fase 1: medir quantas visitas são registradas duas vezes no mesmo lugar e no mesmo dia, um sinal de correção feita "na mão".
- **Custo e riscos:**
  - **Custo:** baixo no banco, com políticas de update e delete só para a dona, e médio na tela.
  - **Regras:** editar não pode mexer em `is_resident`, `publish_at` nem na viagem, que o banco calcula.
  - **Privacidade (9.3):** tornar "só eu" uma visita pública precisa valer na hora, inclusive nos números somados. Apagar precisa tirar a visita das contagens e do selo "primeiro a registrar".
  - **Métricas (P10):** trocar o lugar de uma visita antiga não pode virar atalho para colorir o mapa.
- **Status:** aguardando.

### 5. Editar o perfil

- **Data:** 15/12/2026
- **Ideia:** uma opção "Editar perfil" para corrigir o nome (um erro de digitação no cadastro, por exemplo) e, talvez, trocar o nome de usuário e a cidade de residência. O banco já deixa a dona editar o próprio perfil pela API (política `profiles_update_own`), mas o app não tem a tela: o cadastro acontece uma vez só. Pedido do Victor durante o teste da Fatia 4.2 na nuvem. A Fatia 8 já vai precisar de uma tela de edição para capa, bio e favoritos.
- **Hipótese:** quem erra o nome no cadastro, ou muda de cidade, fica com o perfil errado ou cria outra conta, se não puder corrigir. O perfil público fica errado e, no caso da cidade, os números de morador × visitante também.
- **Como validar:**
  - Fase 0: contar quantos participantes pedem para trocar o nome, o nome de usuário ou a cidade.
  - Fase 1: contar contas criadas e abandonadas logo depois do cadastro, sinal de quem errou e recomeçou.
- **Custo e riscos:**
  - **Nome:** custo baixo. O banco já permite; falta a tela, com as mesmas validações do cadastro. Corrigir um nome errado pode usar a exceção de "dados errados" da regra de promoção.
  - **Nome de usuário:** aparece no endereço público do perfil. Trocar quebra links antigos e libera o nome antigo para outra pessoa, que poderia se passar pela anterior. Precisa de regra: intervalo mínimo entre trocas e o nome antigo reservado por um tempo.
  - **Cidade de residência:** decide se cada visita é de morador ou de visitante (`is_resident`), o atraso de publicação e as abas do mapa. Trocar não pode reescrever as visitas antigas, e é dado privado (seção 9.3). É regra de produto, então precisa de decisão do Victor antes.
- **Status:** decidida em 15/12/2026.
  - **Nome:** promovido para a Fatia 8 pela exceção de "dados errados" da regra de promoção. Entra junto com a tela de capa e bio.
  - **Nome de usuário e cidade de residência:** arquivados (ver "Arquivadas"). Decisão do Victor: depois do cadastro, só o nome muda.

## Como adicionar uma ideia

Copie o bloco abaixo, preencha e adicione uma linha no resumo.

```markdown
### N. Nome curto

- **Data:**
- **Ideia:**
- **Hipótese:**
- **Como validar:**
- **Custo e riscos:**
- **Status:** aguardando | em validação | promovida (v0.x) | arquivada
```

## Arquivadas

Ideias descartadas ficam aqui com o motivo, para a decisão não ser rediscutida do zero.

### Trocar o nome de usuário e a cidade de residência (parte da ideia 5)

- **Data:** 15/12/2026
- **Decisão:** o Victor decidiu que, depois do cadastro, só o nome pode ser editado. O nome de usuário e a cidade de residência ficam fixos.
- **Motivo:**
  - **Nome de usuário:** está no endereço público do perfil. Trocar quebraria links antigos e liberaria o nome antigo para outra pessoa se passar pela anterior.
  - **Cidade de residência:** decide se cada visita é de morador ou de visitante (`is_resident`), o atraso de publicação e as abas do mapa. Trocar mexeria nos números de morador × visitante.
- **Quando rever:** se a Fase 0 ou a Fase 1 mostrarem pessoas que mudaram de cidade ou erraram o nome de usuário e criaram outra conta por isso.

# 0014. Criação e fechamento de lugares pelo app

- **Status:** aceita (Fatia 5)
- **Data:** 2026-12-16

## Contexto

A D4 e a D6 (seção 7.2) deixam qualquer pessoa criar um lugar que não existe na base. Faltava decidir como fazer isso sem abrir a tabela `places` para escrita pela API, sem criar duplicatas e sem revelar quem estava onde.

## Opções consideradas

**Como gravar:**

1. **Liberar `insert` em `places`, com RLS e gatilhos:** padrão do projeto para visitas. Contra: quem chama a API direto cria lugar sem visita, que a D6 reserva a usuários de confiança.
2. **Uma função que cria o lugar e a visita juntos:** se a visita falha, o lugar também não fica. Contra: precisa das permissões do dono do banco (`security definer`), porque a API não escreve em `places`.

**Como achar nomes parecidos:** a semelhança entre os nomes inteiros (`similarity`) ou a do melhor trecho (`word_similarity`, que a busca usa). As duas foram medidas com 600 lugares reais de JF e os vizinhos deles a até 150 m (127 em média).

## Decisão

**Gravar:** opção 2, em `create_visit_at_new_place`. Ela usa sempre `auth.uid()`, exige o cadastro completo e decide sozinha a cidade (pelo ponto), a origem, a verificação e as marcas de visitável e sensível (pela categoria). A visita passa por `create_visit`, com as mesmas regras.

**"Você quis dizer…?":** `similarity` a partir de 0,4, a até 150 m do ponto marcado.

| Medida | `similarity` ≥ 0,4 | `similarity` ≥ 0,5 | `word_similarity` ≥ 0,6 |
| --- | --- | --- | --- |
| Pergunta sem precisar | 11,5% | 5,7% | 9,0% |
| Acha o nome com erro de digitação | 97,9% | 91,9% | 76,3% |
| Acha o nome sem a primeira palavra | 94,7% | 82,0% | 100% |

Uma pergunta a mais custa um toque. Uma duplicata divide as visitas e as notas em dois lugares. Nome igual a até 50 m é recusado pelo banco.

**Quem criou não sai pela API,** nem como o lugar foi verificado, nem a hora da criação ou da mudança. Juntas, essas colunas diriam quem estava em que lugar e quando, antes de a visita aparecer (seção 7.5).

**Esconder as colunas não basta** (achado da revisão automática de segurança, aprovado pelo Victor em 16/12/2026). Na primeira versão, o lugar aparecia na hora e o selo sumia assim que a segunda pessoa registrava visita. Quem consultasse a API várias vezes anotaria a hora em que o lugar surgiu. Quando a visita aparecesse, saberia quem a fez e a que horas, porque só quem criou visitou um lugar ainda não verificado. Agora os dois seguem o prazo de publicação das visitas:

- **O lugar** aparece para os outros quando a primeira visita a ele pode aparecer (`places.visible_at`). Quem tem visita no lugar o vê na hora. Vale também para a visita "só eu": passado o prazo, o lugar aparece, sem dizer de quem é.
- **A confirmação da segunda pessoa** fica em `place_confirmations`, e o RLS só mostra a linha quando a visita dela e a de quem criou podem aparecer. Se bastasse a dela, um lugar com uma visita só, já confirmado, diria que mais alguém esteve lá. É uma tabela à parte porque a hora não pode sair pela API e porque, assim, nada precisa rodar na hora certa (a mesma ideia do fim da viagem, no [ADR 0011](0011-publicacao-viagens-e-colunas-escondidas.md)).
- **O gatilho `sync_new_place`** refaz as duas contas quando uma visita entra ou muda de hora (viagem que continua ou acaba, e "Publicar agora"). O que já apareceu não some.
- **Amigos no mesmo lugar novo:** se a pessoa cria um lugar de mesmo nome, a até 50 m de um que ainda não apareceu para ela, a visita entra no que já existe. A resposta é a de um lugar novo.

**Não verificado:** é o `status` `pending` sem confirmação visível. Não há uma coluna `is_verified`; as funções de busca devolvem esse campo calculado.

**Verificação pelo GPS:** a posição do aparelho vai só para a conta de distância (até 100 m), exige o consentimento de localização e não fica guardada. O app não a manda quando a margem de erro passa de 100 m.

**Usuário de confiança:** 10 ou mais lugares próprios verificados pelo GPS ou confirmados por uma segunda pessoa, e nenhum que já existia (mesclado).

**Fechamento (mudança na D2, aprovada pelo Victor em 16/12/2026):** a visão fecha o lugar com 1 sinalização se não houver visita nos últimos 6 meses. Com o app novo, quase nenhum dos 19.419 lugares tem visita, e uma pessoa sozinha fecharia quase qualquer um. Por isso, lugar que nunca teve visita no Lugora precisa de 2 sinalizações, de pessoas diferentes. A regra de 1 sinalização vale só para o lugar que já teve visita, mas nenhuma nos últimos 6 meses.

**Como os avisos funcionam (Entrega 2):** uma função só, `flag_place`, com as permissões do dono. A tabela `place_flags` não aceita escrita pela API, e cada pessoa lê só o lugar e o tipo dos próprios avisos.

- **Só contam visitas públicas que já apareceram.** Se uma visita "só eu" mantivesse o lugar aberto ou cancelasse um aviso, quem avisou descobriria que alguém esteve lá. O custo: um lugar com visitas só privadas pode fechar com 2 avisos.
- **A visita antiga da regra de 1 aviso** precisa ser de outra pessoa e ter sido registrada há mais de 6 meses. Senão, bastaria registrar hoje uma visita com data do ano passado para fechar o lugar sozinho.
- **Só "fechou de vez" fecha.** "Fechou temporariamente", "mudou de endereço" e "duplicado" ficam guardados para revisão, na view `private.place_reviews`, fora da API. Não há tela para reabrir um lugar, então esconder um que só está em reforma seria pior.
- **A correção de categoria** liga a proteção de lugar sensível, mas nunca a desliga: duas pessoas não podem fazer as visitas a um hospital nascerem públicas. Residencial não entra nem sai por aviso.
- **A importação do Overture** não desfaz uma correção nem reabre um lugar fechado.

## Consequências

- Dois amigos que escrevem nomes diferentes para o mesmo lugar novo, antes do prazo, criam dois lugares: "Você quis dizer…?" não mostra o que ainda não apareceu. O aviso de "duplicado" (Entrega 2) existe para isso.
- **Riscos que continuam:** com a visita pública, quem a vê num lugar não verificado deduz que aquela pessoa o criou. E quem consulta a API a cada minuto estima a hora do registro em casa, porque o prazo é de 24 horas: é o risco já aceito no [ADR 0011](0011-publicacao-viagens-e-colunas-escondidas.md).
- **Quem entra num lugar que ainda não tinha aparecido pode notar que não foi a primeira pessoa:** depois de salvar, o nome, a categoria e o ponto são os de quem criou, e o selo pode aparecer mesmo com o GPS. Fica sabendo que alguém registrou ali há pouco tempo, não quem. Para usar isso de propósito, é preciso acertar o nome exato de um lugar que não está na base, a até 50 m. Cada erro cria um lugar e gasta um dos 5 do dia. Errar a nota de propósito, para desfazer a tentativa, não ajuda: a função esconde os detalhes do erro, que trariam o id do lugar. A alternativa, criar sempre outro lugar, duplicaria justamente o caso mais comum: amigos juntos num lugar novo. Revisar no portão do beta.
- O aparelho pode mentir a posição. A segunda visita, as sinalizações (Entrega 2) e o limite de 5 por dia existem para isso.
- Uma pessoa com duas contas, cada uma com 3 visitas, consegue fechar um lugar ou trocar a categoria dele. A mudança pode ser desfeita no banco, e os avisos ficam guardados.
- Uma pessoa com duas contas consegue verificar o próprio lugar. Sem uma tela de moderação, o risco fica aceito até o beta.
- Só dá para criar lugares no Brasil, porque `cities` só tem cidades brasileiras. A Fatia 6 decide a lista mundial.
- A atualização mensal do Overture (Fatia 10) precisa anexar o GERS ao lugar criado por usuário, em vez de duplicar (D6).
- Se a pessoa exclui a conta, o lugar fica, sem ligação com ela.

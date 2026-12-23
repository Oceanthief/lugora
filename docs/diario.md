# Diário do projeto

O que aconteceu em cada sessão, da mais nova para a mais antiga. Uma entrada curta por sessão, com links para PRs e documentos. O retrato de agora fica em [estado-do-projeto.md](estado-do-projeto.md).

## 23/12/2026

- O Victor aplicou na nuvem as migrações das Entregas 2 e 3 da Fatia 8, com `npx supabase db push --remote`. A CLI deste PC estava sem login e sem vínculo com o `lugora-homologacao`; ele refez os dois (`login` e `link`). Na versão 3 da CLI, o `db push` sem `--remote` tenta o banco local do Docker. A lista remota de migrações confirma as duas: `20261222220811` e `20261222235324`.
- Com o "aprovo tudo" dele, **Entrega 2 concluída** (PR #39) e **Entrega 3 concluída** (PR #40, com o alvo trocado para a `main`), as duas com merge pelo Claude e o CI verde, só com os testes automáticos. As três entregas da Fatia 8 estão na `main`; falta o teste dele no celular, quando o preview da `fatia/08-visual-do-perfil` entrar no Turnstile.
- **Fatia 9 começou**, com o plano aprovado pelo Victor em três entregas (seguir e perfil privado; feed e "Em alta"; bloquear e denunciar) e as quatro recomendações aceitas: perfil privado só muda o seguir, listas só da própria pessoa, bloqueio em mão dupla, "Em alta" da cidade de residência.
- **Entrega 1 da Fatia 9** (seguir e perfil privado) pronta no PR #41 (rascunho): políticas de `follows`, gatilho que decide o status, `profiles.is_private`, `follow_counts`, botão de seguir, listas, pedidos, interruptor nas Configurações e "Encontrar pessoas" no Feed. Espera o SQL aprovado, a migração na nuvem e o teste no celular.
  - Quando um perfil deixa de ser privado, os pedidos que esperavam são aceitos pelo banco: é o que a pessoa quis dizer ao abrir o perfil.
  - O feed continua com os dados de exemplo até a Entrega 2; só ganhou a busca de pessoas.
  - O CI pegou três coisas: o gatilho mudava o status das cargas sem sessão (agora só age com `auth.uid()`); o teste 14, da Fatia 2, dizia que a API não escrevia em `follows`; e o Supabase local manda um código por e-mail a cada 60 s, então a conta A do teste de fluxo ficou logada num navegador próprio.
- O Victor aplicou a migração da Entrega 1 na nuvem (na primeira tentativa, fora da pasta do projeto, a CLI escolheu o outro projeto da conta e parou antes de conectar; nada mudou lá). **Entrega 1 da Fatia 9 concluída** (PR #41, merge pelo Claude com o CI verde, só com os testes automáticos).
- **Entrega 2 da Fatia 9** (feed e "Em alta") pronta no PR #42 (rascunho): view `feed_visits` com `security_invoker`, função `trending_places` com privilégio (a data de publicação e a cidade de residência não saem pela API), quatro parâmetros novos, o feed real no visual A da Fatia 4.1 com "Carregar mais", e o "Em alta" em fileira no celular e em coluna no computador. Espera o SQL aprovado, a migração na nuvem e o teste no celular.
  - O feed pede à view só os ids e os números; pessoa, lugar, fotos e ocasiões vêm em pedidos separados, cada um pelo próprio RLS, para não depender de a API descobrir as relações de uma view.
  - "Carregar mais" é um link (`?mais=2`): funciona sem JavaScript e dá um endereço para voltar.
- O Victor aplicou a migração da Entrega 2 na nuvem e pediu o merge. **Entrega 2 da Fatia 9 concluída** (PR #42, merge pelo Claude com o CI verde, só com os testes automáticos). Segue a Entrega 3.
- **Entrega 3 da Fatia 9** (bloquear e denunciar) pronta no PR #43 (rascunho): tabelas `blocks` e `content_reports`, a função `private.is_blocked_between` em todas as leituras (política de `profiles`, visitas, fotos, favoritos, números, selo, feed), o menu "⋯" no perfil de outra pessoa e em cada cartão do feed, "Pessoas bloqueadas" nas Configurações e a exportação com bloqueios e denúncias. Espera o SQL aprovado, a migração na nuvem e o teste no celular.
  - Bloquear apaga o seguir nos dois sentidos, pelo banco. Desbloquear só devolve a visibilidade: quem quiser seguir de novo, segue de novo.
  - A denúncia não tem texto livre (seção 7.13) e só quem denunciou vê a própria, sem o status: a revisão é do Victor, no Studio.
  - O gatilho da denúncia recusa o que a pessoa não vê e o que é dela, para a tabela não virar um jeito de descobrir ids.
  - O CI pegou quatro coisas: a API não lê `photos.user_id` nem `blocks.blocker_id` (o gatilho passou a achar a dona da foto pela visita, e o "Desbloquear" filtra só pela pessoa bloqueada); o `summary` do menu não tem papel de botão para o Playwright; e as Configurações não estão na barra de navegação.
- O Victor aplicou a migração da Entrega 3 na nuvem e pediu o merge. **Entrega 3 da Fatia 9 concluída** (PR #43, merge pelo Claude com o CI verde, só com os testes automáticos). As três entregas da Fatia 9 estão na `main`; a fatia fecha com o teste dele no celular.
- **Fatia 10 começou**, com o plano aprovado pelo Victor em cinco entregas e as recomendações aceitas (Fase 0 depois, domínio e projeto de produção são dele, contato no domínio, login com Google fica). As decisões estão no estado do projeto.
- **Entrega 1 da Fatia 10** (métricas e páginas públicas) pronta no PR #44 (rascunho): tabela `events` gravada por gatilhos e pela função `track_event` (ADR 0020), sem leitura pela API e ligada à pessoa só com o consentimento de análises; `/sobre` com a atribuição da seção 10 e as licenças em `LICENSES/`; `/termos` novo e `/privacidade` revisada, com a versão `2026-12-rascunho`. Espera o SQL aprovado, a migração na nuvem e o teste no celular.
  - A política de privacidade estava atrasada em relação ao app: dizia que as fotos eram só da pessoa (as fotos seguem a visita desde a Fatia 8) e não falava de seguir, bloqueios, denúncias nem eventos.
  - O aviso oficial da Foursquare (NOTICE.txt) não baixou do site do Overture; o `LICENSES/NOTICE.md` repete o texto da página de atribuição.
  - O repositório não tem licença para o código. Decisão do Victor, registrada como pendência.
  - O CI pegou três coisas no teste novo: a carga de exemplo também gera eventos, a visita era gravada com `id` (coluna que a API não escreve) e avisar sobre um lugar exige três visitas.
- O Victor aplicou a migração da Entrega 1 na nuvem e pediu o merge. **Entrega 1 da Fatia 10 concluída** (PR #44, merge pelo Claude com o CI verde, só com os testes automáticos). Segue a Entrega 2.
- **Entrega 2 da Fatia 10** (atualização incremental do Overture) pronta no PR #45 (rascunho): `pipelines/overture/atualizar_lugares.py` lê o changelog da release só dentro de Juiz de Fora e aplica as mudanças com as regras da carga inicial; a migração `20261223230000_import_flags` deixa `place_flags` aceitar avisos do pipeline, sem pessoa (`source = 'import'`), e acrescenta a `overture_imports` a release anterior, a origem e os confirmados (ADR 0021). Espera o SQL aprovado, a migração na nuvem e a primeira rodada real, pelo Victor.
  - O changelog do Overture compara só com a release imediatamente anterior e lista as colunas alteradas; mudança só em fontes, telefones e sites é ignorada, porque o Lugora não guarda isso.
  - Um registro removido é procurado, pelo nome e a 50 m, entre os adicionados do mesmo mês antes de virar aviso: o Overture troca o identificador de um lugar com alguma frequência.
  - O aviso do pipeline conta na mesma soma que os das pessoas, mas o atalho da visita antiga (ADR 0014) fica só com quem avisa pelo app.
  - A migração `20261223230000_import_flags` entrou na nuvem em 23/12/2026 (Victor). O `python` não existe no PATH do PowerShell dele, e a senha da nuvem não passa pelo `.env`: o `preparar-nuvem.ps1` ganhou o modo `-Atualizar`, sem Docker e sem testes, com `-Simular`, `-Completo` e `-Python` para o caminho do interpretador.
  - A regravação de um registro alterado precisava preservar a história do lugar (`merged_gers_ids`, `other_names`), que o changelog não traz; a carga inicial não tinha esse problema, porque trazia tudo.

## 22/12/2026

- **Fatia 7 começou**, com o plano aprovado pelo Victor em duas entregas: foto no registro e "Completar depois". A **Entrega 1** está pronta no PR #34 (rascunho) e espera o SQL aprovado, a migração na nuvem e o teste no celular.
  - Decisão do Victor: o GPS da foto segue o consentimento de localização. Sem ele, só a data é sugerida.
  - A Vercel recusa pedidos acima de 4,5 MB, e uma foto de celular passa disso. Por isso, o navegador lê a data e o GPS e reduz a foto; o servidor recodifica em WebP com o `sharp` e confere que não sobrou metadado ([ADR 0017](decisoes/0017-envio-de-fotos.md)).
  - O caminho dos arquivos virou uma coluna calculada pelo banco: o primeiro jeito, com o gatilho, obrigava o app a mandar um caminho que o banco ia trocar.
  - A foto de exemplo dos testes é sintética, com data e GPS em cima de um lugar fictício. Um teste de fluxo a envia direto à rota, sem passar pela redução do navegador, e confere o arquivo salvo (teste de aceitação 8).
  - Os prints mostraram as miniaturas redondas, com o canto dos botões; passaram a usar o canto dos cartões.
  - A revisão de segurança automática, depois do push, achou um jeito de passar do limite de fotos pela API: cadastrar, subir os arquivos, tirar só o cadastro e repetir. Corrigido antes da nuvem: o cadastro só sai depois dos arquivos. Uma segunda rodada achou a brecha de um envio e uma exclusão no mesmo instante; os dois passaram a pegar a mesma trava, conferida com duas conexões ao mesmo tempo no banco local.
  - Testes: 602 de banco (46 novos), 485 de lógica (24 novos) e 18 de fluxo (4 novos).
  - O projeto da nuvem estava pausado pelo plano grátis, depois de dias sem uso; o Victor clicou em "Resume project", e os dados voltaram intactos.
  - Nuvem: o Victor aprovou o SQL e o Claude aplicou a migração `create_photos`. Conferido só com leitura: a pasta privada, as seis regras de acesso, os dois gatilhos e os limites; o banco segue com 357 MB.
  - Teste no celular, conferido na nuvem só com leitura: 1 foto, com a foto e a miniatura em WebP, e nenhum arquivo sem cadastro. O Victor perguntou por que a foto não aparece no lugar, no mapa: isso é da Entrega 2.
  - **Entrega 1 concluída** (PR #34, merge pelo Claude com o CI verde).
- **Entrega 2 da Fatia 7** pronta no PR #35 (rascunho): a foto no cartão do lugar no mapa, com "Tirar foto" depois de uma confirmação, e a tela "Completar depois", com a entrada no Perfil. Sem migração.
  - Decisão do Victor: a lista conta lugares, não visitas. Um lugar sai dela quando qualquer visita a ele tem foto, e a foto nova vai para a visita mais recente.
  - O primeiro teste de fluxo achou um erro no Perfil: a consulta filtrava as fotos pela pessoa, mas essa coluna não sai pela API. O RLS já só entrega as fotos da própria pessoa; o filtro saiu.
  - Os prints mostraram o cartão do mapa e a tela nova nos dois temas, no celular e no computador.
  - Testes: 498 de lógica (13 novos) e 20 de fluxo (2 novos).
  - No CI, o teste de fluxo do Quero ir falhou uma vez, sem relação com a entrega, e passou ao rodar de novo. Ficou anotado nos riscos do estado.
  - Teste no celular, conferido na nuvem só com leitura: o Victor testou e funcionou. Na nuvem ficou a foto da Entrega 1, com os dois arquivos, e nenhum arquivo sem cadastro; nenhuma foto nova ficou salva depois do PR.
  - **Entrega 2 concluída** (PR #35, merge pelo Claude com o CI verde). Com ela, a **Fatia 7 terminou**.
- **Fatia 8 começou**, com o plano aprovado pelo Victor em três entregas: Configurações e direitos da LGPD, perfil público e visual do perfil. A **Entrega 1** está pronta no PR #36 (rascunho) e espera o SQL aprovado, a migração na nuvem e o teste no celular.
  - Decisões do Victor: a capa do perfil é automática (a foto do primeiro favorito, só para quem pode ver essa foto); a aba Listas fica para a Fase 2; e o selo "1º a registrar" entra nesta fatia.
  - Ao ler a fatia, apareceu uma lacuna do roadmap: a página do lugar (`/lugar/[id]`) está no glossário e nos testes de aceitação 1, 6 e 9, mas em nenhuma fatia. Ficou como decisão pendente no estado.
  - A tela `/configuracoes` muda o nome, a visibilidade padrão, "mostrar minha cidade" e os consentimentos. O banco deixou de aceitar mudança no @ e na cidade pela API (decisão de 15/12/2026), e três testes antigos do banco foram ajustados a isso.
  - Exportar e excluir ([ADR 0018](decisoes/0018-exportar-e-excluir-a-conta.md)): sem a chave `service_role`, quem junta os dados e apaga a conta são funções do banco que só mexem nos dados de quem está logado. Os arquivos das fotos saem antes, pela API do Storage, e o banco recusa excluir enquanto sobrar algum. As fotos vão no arquivo como links de 24 horas, porque a Vercel não deixa a resposta passar de 4,5 MB.
  - O consentimento não pôde usar o "upsert" da API, que regravaria todas as colunas; virou a função `set_consent`.
  - O primeiro teste de fluxo da exclusão achou dois avisos com o papel de alerta na tela: o do erro e o do Next, que anuncia a troca de página. O teste passou a procurar o aviso pelo id.
  - Na suíte inteira de fluxo, 2 testes do "Já estive" falharam uma vez: o mapa ficou carregando e o e-mail de teste caiu a conexão. Rodados de novo, passaram. É a memória curta do PC, não a entrega.
  - Testes: 647 de banco (45 novos), 514 de lógica (16 novos) e 23 de fluxo (3 novos).
  - A Política de Privacidade ainda dizia que as telas para exportar, excluir e retirar um consentimento viriam depois; passou a apontar para as Configurações. Também passou a citar as fotos, que faltavam desde a Fatia 7.
  - Nuvem: antes, conferido só com leitura que o dono das funções pode apagar um login. O Victor aprovou o SQL e o Claude aplicou a migração `account_settings`. Conferido de novo: as quatro funções só atendem quem está logado, a API muda o nome, a visibilidade padrão e "mostrar minha cidade", mas não o @ nem a cidade, e o banco segue com 357 MB.
- O Victor mostrou o site do Viajantes App como referência. Três ideias podem servir ao Lugora: "Como chegar" no cartão do lugar, registrar sem internet e atributos práticos dos lugares. Esperam o Victor dizer se viram registro com a skill `ideia`.
- **Pesquisa** pedida pelo Victor: o Viajantes App a fundo (não é concorrente direto; o paywall de 23/11 foi desfeito em 09/12 depois da revolta nas lojas), o que as pessoas elogiam e reclamam no Polarsteps, been, Pin Traveler, Wanderlog, Beli, Swarm e na Linha do tempo do Google, e a recapitulação dos lugares de JF (102 curados, 80 de comer e beber; base do Overture duas releases atrás). Está no PR #37 (rascunho), em [docs/pesquisas](pesquisas/2026-12-22-viajantes-app-e-concorrentes.md).
- **Entrega 1 da Fatia 8 concluída** (PR #36, merge pelo Claude com o CI verde). Por decisão do Victor, o merge foi feito **só com os testes automáticos**; o teste no celular fica para o preview da Entrega 2, quando ele entrar no Turnstile. O CI da `main` passou depois do merge.
- O Victor testou a Entrega 1 no celular: "funcionou tudo perfeitamente". O risco de "Entrega 1 sem teste no celular" saiu do estado.
- **Entrega 2 da Fatia 8** (perfil público) pronta no PR #39 (rascunho), com o plano aprovado pelo Victor, incluindo o link "Ver como os outros veem". Espera o SQL aprovado, a migração na nuvem e o teste no celular.
  - A regra "quem pode ver esta visita" saiu da política de `visits` e virou a função `private.visit_visible_to_viewer`, usada pela política e pelas duas funções novas do perfil, `profile_summary` e `profile_map` ([ADR 0019](decisoes/0019-regra-de-visibilidade-compartilhada.md)). Os números que alguém vê são somados só com as visitas que essa pessoa pode ver; o mapa é só de cidades, sem nenhum lugar.
  - Os @ `completar` e `ja-estive` passaram a ser reservados no banco e no cadastro, porque são endereços do app dentro de `/perfil`. O mínimo de 10 visitas do índice morador × visitante foi para `app_parameters`.
  - A rota `/perfil/[username]` é a primeira rota dinâmica do app, e o build caiu: a barra inferior lê o endereço atual e o Next exige um Suspense em volta dela. A barra ganhou uma versão sem aba marcada, que serve de reserva.
  - O teste de fluxo falhou três vezes no CI antes de passar: o Registrar guarda o painel "Visita salva" na memória e esconde o formulário; o Next guarda a página anterior escondida no DOM, e o "Mora em" do meu perfil entrava na contagem da visão pública; e o nome da pessoa aparecia em três títulos. Nada disso era defeito da entrega.
  - Este PC não tem Docker: o pgTAP e o Playwright rodaram só no CI, o `database.types.ts` foi editado à mão (regerar depois) e não houve prints. Está avisado no PR.
  - Testes: 674 de banco (27 novos), 527 de lógica (13 novos) e 24 de fluxo (1 novo). CI verde nos quatro jobs.
- O Victor aprovou o SQL da Entrega 2 e disse que aplica a migração e testa no celular depois; pediu para seguir.
- **Entrega 3 da Fatia 8** (visual do perfil) pronta no PR #40 (rascunho), em cima da branch da Entrega 2, com o CI verde. Espera o merge do #39, o SQL aprovado, a migração na nuvem e o teste no celular.
  - O topo com capa, avatar, nome, @, bio e números; os favoritos em retratos 3:4; as abas Diário (por mês, com a primeira foto de cada visita) e Quero ir (só da dona); o selo "1º a registrar". No computador, o topo vira uma coluna fixa à esquerda.
  - Banco: `profiles.bio`, a tabela `favorite_places` (só lugar visitado, até o parâmetro `profile_max_favorites`), a função `set_favorite_places`, o selo pela função `first_to_register_visits` e `my_published_visits` para o "ver como os outros veem". As fotos passaram a seguir a visita: quem pode ver a visita vê as fotos dela, no banco e no Storage, como combinado na Fatia 7. O @ `favoritos` ficou reservado. Exportar meus dados leva a bio e os favoritos.
  - Achado pelo teste de fluxo: no "ver como os outros veem", o RLS entregava à dona todas as visitas, inclusive as "só eu". A visão pública dela passou a filtrar pelas públicas já publicadas, que só o banco sabe dizer (a data de publicação não sai pela API).
  - Os favoritos e o Diário ainda não abrem uma página do lugar: `/lugar/[id]` segue sem fatia (decisão pendente).
  - Testes: 709 de banco (35 novos), 545 de lógica (18 novos) e 25 de fluxo (1 novo). CI verde nos quatro jobs. Sem Docker neste PC, o `database.types.ts` foi editado à mão e não houve prints.

## 17/12/2026

- **Entrega 3 da Fatia 6 concluída** (PR #33, merge pelo Claude com o CI verde): o mapa de países. Com ela, a **Fatia 6 terminou**.
  - Decisões do Victor: território conta como país à parte; área em disputa conta só como cidade, com o aviso "(área em disputa)"; o Kosovo conta como país ([ADR 0016](decisoes/0016-mapa-de-paises.md)).
  - Os contornos ficam num arquivo do app, gerado por um script novo do pipeline, e não no banco da nuvem, que está em 357 MB de 500 MB. Com a simplificação de cobertura do DuckDB, os vizinhos não ganham frestas. São 252 países e territórios, com 164 KB comprimidos, e rodar de novo dá o mesmo arquivo.
  - O primeiro relatório do script contou Saba, Santo Eustáquio e Jan Mayen como áreas em disputa, porque também têm código X. Corrigido: território nunca é área em disputa, e um teste liga a regra do app ao arquivo.
  - O arquivo é uma base derivada pública do OpenStreetMap: declara a licença ODbL, e o mapa credita "Países: Overture Maps Foundation". Os prints mostraram que, no celular, a atribuição passou a ocupar duas linhas e ficava atrás da legenda; os cartões de baixo subiram.
  - Na aba Viagens, a cor de cada país conta os lugares visitados em viagem, para bater com a lista que aparece embaixo dele.
  - Testes: 554 de banco, 454 de lógica, 179 do pipeline e 14 de fluxo.
  - Nuvem: o Victor aprovou o SQL e o Claude aplicou a migração `add_country_levels`. Conferido só com leitura: o parâmetro novo está lá, a tabela continua só com a leitura liberada, e o banco segue com 357 MB.
  - Teste no celular, conferido na nuvem só com leitura: o Victor marcou uma cidade de Portugal e uma da Cisjordânia. No banco, o nome da Cisjordânia está em árabe; o app mostra o nome em português, da lista própria de nomes de áreas.

- **Entrega 1 da Fatia 6 concluída** (PR #31, merge pelo Claude com o CI verde).
  - O Victor criou uma senha nova para o banco da nuvem, porque o Supabase não mostra a antiga, e rodou o script da carga: 87.968 cidades do exterior e 53 territórios, em 125 s. O banco foi a 357 MB de 500 MB.
  - No mesmo script, 2 dos 27 arquivos de teste do banco falharam na nuvem. Eles começam apagando todos os lugares, dentro de uma transação desfeita no fim, e o lugar do Quero ir do Victor impedia isso. Nada mudou na nuvem. O erro foi reproduzido no banco local com um item no Quero ir, e os dois testes passaram a tirar os itens antes dos lugares.
  - Teste no celular, conferido na nuvem só com leitura: 8 cidades marcadas, todas do Brasil, uma com ano. A busca do exterior não foi usada no celular; os dados dela foram conferidos na nuvem.
- **Entrega 2 da Fatia 6 concluída** (PR #32, merge pelo Claude com o CI verde): o visual do mapa escolhido na Fatia 4.1. O Victor testou no celular e funcionou. Não mexe no banco, então não houve o que conferir na nuvem.
  - O mapa base segue o tema do aparelho: `positron` no claro e `fiord` no escuro, com os nomes dos bairros na cor do texto. Vale também para o mapa de "Não achei o lugar".
  - Os lugares viraram pílulas com o ícone e a nota; quem cobriria outra pílula vira um ponto. As cidades e as marcadas também são HTML, com as classes dos tokens. As cores fixas do mapa (`mapColors`) saíram.
  - Tocar num pino ou num lugar da lista abre um cartão (embaixo no celular, à direita no computador), no lugar do balão. No computador, a lista fica sempre à esquerda.
  - Os prints acharam um defeito antes do PR: o toque no pino chegava também ao mapa, que fechava o cartão na mesma hora. Corrigido, com um teste de fluxo novo.
  - Testes: 433 de lógica (contraste dos pinos nos dois temas) e 14 de fluxo.

## 16/12/2026

- **Fatia 6 começou**, com o plano aprovado pelo Victor em três entregas. A **Entrega 1, "Já estive"**, está pronta no PR #31 e espera o teste no celular.
  - Decisões do Victor: a cidade marcada conta em cidades e países, mas não em lugares e visitas; tem cor própria no mapa; só a própria pessoa vê; e o ano é opcional e aparece só no perfil.
  - Cidades do exterior: 87.968, do Overture, só com o ponto ([ADR 0015](decisoes/0015-cidades-do-mundo.md)).
  - Telas: um passo a mais no fim do cadastro, que dá para pular, e a página "Já estive" no perfil, com busca, ano e o botão de tirar. No mapa e na lista, as cidades marcadas aparecem em Viagens, ou em Minha cidade se for onde a pessoa mora.
  - No celular, o mapa não afasta o bastante para mostrar Nova York e Tóquio juntas. Ele abre no trecho do mundo com mais cidades; as outras aparecem ao arrastar, e a lista mostra todas.
  - Testes: 552 de banco (45 novos), 429 de lógica (28 novos), 165 da importação (20 novos) e 14 de fluxo (3 novos). Um dos de fluxo achou um erro antes da nuvem: o ano não era salvo, porque a API pedia de volta o dono da marcação, que não sai por ela.
  - Nuvem: o Victor aprovou o SQL e o Claude aplicou a migração `create_marked_cities`. Conferido só com leitura: sem login, nada; com login, só as próprias marcações.
- **Fatia 5 concluída**, com o plano aprovado pelo Victor, em duas entregas: criar lugar e informar problema.
  - **Entrega 1 concluída** (PR #29, merge pelo Claude com o CI verde): o botão "Não achei o lugar" na tela Registrar cria o lugar junto com a visita. Antes, o app pergunta "Você quis dizer…?" se houver nome parecido a até 150 m. As decisões estão no [ADR 0014](decisoes/0014-criacao-de-lugares.md).
  - Regra mudada com o aval do Victor: um lugar que nunca teve visita só fecha com 2 avisos de pessoas diferentes.
  - Testes, depois de recriar o banco do zero: 441 de banco (71 novos), 388 de lógica (35 novos) e 10 de fluxo (3 novos).
  - O limite de semelhança dos nomes (0,4) foi medido com 600 lugares reais de JF: pega de 92% a 100% das variações de nome e pergunta à toa em 11,5% dos casos.
  - Privacidade: a revisão da sessão principal não achou nada, mas a revisão automática depois do push achou dois vazamentos, reproduzidos no banco local. O lugar novo aparecia antes da visita, e o selo sumia na hora em que outra pessoa registrava. Com o aval do Victor, os dois passaram a seguir o prazo de publicação das visitas. Uma terceira rodada achou mais um: uma nota inválida devolvia, na mensagem de erro, o id de um lugar escondido. Corrigido antes de ir para a nuvem.
  - A regra nova deixou a busca lenta logo depois de uma carga (15 s, sem as estatísticas da tabela). Corrigido na própria função: 0,13 s no mesmo caso.
  - Nuvem: o Victor aprovou o SQL final, e o Claude aplicou a migração `create_places_from_app`. Conferido só com leitura: sem login, nada; com login, ninguém escreve em `places` nem lê quem criou ou a que horas. Os 19.419 lugares continuam lá (316 MB de 500 MB).
  - O Victor testou no celular, pelo preview, e disse que funcionou. Na conferência da Entrega 2, a nuvem não tinha nenhum lugar criado por pessoa, e nada tinha sido apagado. A criação de um lugar na nuvem só foi confirmada no teste da Entrega 2.
  - **Entrega 2 concluída** (PR #30, merge pelo Claude com o CI verde): o "Informar problema", em Registrar e no Quero ir. Dois avisos de pessoas diferentes fecham o lugar ou corrigem a categoria. O lugar fechado sai da busca e fica na lista e no mapa de quem já tinha, com o selo "Fechado". Os outros avisos ficam guardados para revisão. O Victor aprovou o SQL antes da tela.
  - Testes da Entrega 2: 507 de banco (66 novos), 401 de lógica (13 novos), 145 da importação (1 novo) e 11 de fluxo (1 novo, com duas contas).
  - A CI achou um defeito da Entrega 1: tocar em "Continuar" com o mapa ainda deslizando perdia o ponto marcado. Medido no PC: com o toque até 0,08 s depois de soltar o mapa, funcionava 1 vez em 12. Corrigido: 12 em 12.
  - Nuvem: com a CI verde e o SQL igual ao aprovado, o Claude aplicou a migração `create_place_flags`. Conferido só com leitura: sem login, nada; com login, só o lugar e o tipo dos próprios avisos, sem escrita direta. Continuam lá os 19.419 lugares (316 MB de 500 MB).
  - Teste do Victor no celular, em duas rodadas. Na primeira, as telas abriram, mas nada chegou ao banco: as funções de criar lugar e de avisar não tinham sido chamadas. O merge esperou, com um passo a passo até o último botão. Na segunda, a nuvem mostrou o lugar criado ("não verificado"), três visitas e um aviso de "fechou de vez", com o lugar ainda ativo, como manda a regra dos 2 avisos.
  - Aprendizado: depois de um teste no celular, conferir na nuvem o que foi gravado antes do merge.
- **Fatia 4.1 concluída** (PR #28, merge pelo Claude com o CI verde): o Victor viu as duas versões de cada tela com fotos e seguiu as três sugestões do Claude.
  - Mapa: pílulas com a nota sobre o mapa calmo, escuro no tema escuro (Fatia 6). Perfil: capa, favoritos e diário em lista (Fatia 8). Feed: lista do mais recente, com o "Em alta" também no celular (Fatia 9). Os detalhes estão em [identidade.md](design/identidade.md#direções-das-próximas-telas).
  - Fotos: as que estavam na pasta são de outros autores (TripAdvisor, UFJF e Prefeitura). Serviram só para a comparação, no PC, e não foram para o repositório nem para o site.
  - A página `/prototipos`, o script das fotos e o `sharp` saíram do app. Tudo fica no commit `ded2e3a`.
- **Fatia 4.3 concluída** (PR #27, merge pelo Claude com o CI verde): a aba Quero ir usa dados reais. Salva um lugar pela busca, com o link de onde você viu, mostra a lista e tira dela.
  - Banco: `lists` e `list_items`, só para a dona. Mudança em relação ao plano: só entra lugar que aparece na busca.
  - Testes: 370 de banco (25 novos), 370 de lógica (36 novos) e 7 de fluxo (1 novo).
  - Nuvem: o Victor aprovou o SQL e o Claude aplicou a migração `create_lists`. As permissões foram conferidas na nuvem, só com leitura: sem login, nada; com login, só a própria lista. Antes da migração, a aba dava erro no preview, como esperado.
  - O Victor testou no celular e funcionou.
  - Revisão de privacidade feita pela sessão principal, com a lista do `revisor-privacidade`: sem achados.
- No dia 15, a memória do PC acabou durante os testes do banco e o Docker travou. O Victor reiniciou o Windows, e os mesmos testes passaram em 11 segundos.

## 15/12/2026

- [Auditoria completa](auditorias/2026-12-15.md): segurança, pontas soltas, a ideia e o design para retenção.
- Achado principal de segurança: o login por código não tem captcha. Fica para a Fatia 4.2.
- Ponta solta: o #21 entrou às 13h02 de 04/12, e dois commits enviados depois ficaram fora de qualquer PR. Eles vão no PR #22, junto com a auditoria.
- Nenhum commit entre 04/12 e 15/12. A Fatia 4 (#11) segue fora da `main`, e a Fase 0 não começou.
- O Victor fez o merge do #22 e do #23, e autorizou o Claude a fazer os merges daqui para a frente. O cronômetro do registro passou para a Fatia 4.2, e o captcha do login entrou nela.
- **A Fatia 4 entrou na `main`:** o Claude fez o merge do #11, com o CI todo verde. É o primeiro merge feito pelo Claude.
- Dependabot em dia: o Claude revisou o #2, o #5 e o #12, pediu ao Dependabot para refazê-los em cima da `main` atual e fez os três merges com o CI verde. Não há PR aberto.
- Pendente no PC do Victor: `pip install -U duckdb` no ambiente dos pipelines, para chegar à versão mínima nova (2.0.1).
- **Fatia 4.2 concluída** (PR #26, merge pelo Claude com o CI verde). O Lugora funciona no preview da Vercel, também no celular. Durante a fatia, a 4.1 ficou pausada.
  - Captcha no login com o Cloudflare Turnstile ([ADR 0013](decisoes/0013-captcha-no-login.md)). Pedidos sem token ou com token falso são recusados (`captcha_failed`). No celular, o toque saía antes de a Cloudflare terminar; agora os botões esperam o token, com "Verificando…".
  - Nuvem: duas migrações aplicadas e a configuração do login enviada. A nuvem mandava códigos de 8 dígitos, e o app espera 6. O SMTP do Resend já estava cadastrado. Sem domínio, ele só entrega para o e-mail da conta (erro 550 com outro endereço).
  - Os testes do banco não rodam na nuvem pelo `--linked`: o usuário temporário da CLI não tem as permissões do `postgres`. A tentativa de contornar isso nos arquivos de teste foi desfeita. O script `pipelines/preparar-nuvem.ps1` roda os testes e a carga com a senha digitada pelo Victor, sem a senha na linha de comando (achados da revisão de segurança automática). Resultado: 345 de 345 testes, 219 países, 5.571 cidades e 19.419 lugares, 317 MB de 500 MB.
  - Uma troca da chave secreta do captcha no painel quebrou o login por um tempo (`invalid-input-secret` no log do Auth). Corrigida pelo Victor.
  - Limite de escritas conferido em duas partes: testes do banco na nuvem e uma escrita real do app no contador. Celular: "Perto de você", busca e registro em menos de 20 segundos.
- Ideia 5 registrada: editar o perfil (nome, nome de usuário e cidade). No mesmo dia, o Victor decidiu: só o nome poderá ser editado, na Fatia 8. Nome de usuário e cidade ficam fixos.
- O `pip install -U duckdb` pendente foi resolvido pelo script da nuvem, que instala o `requirements.txt` antes da carga.

## 04/12/2026

- Criada a primeira leva de agentes (PR #18): `implementador-banco`, `implementador-web`, `implementador-pipelines` e `revisor-de-pr`. O catálogo, com os planejados, está em [agentes.md](agentes.md).
- Criada a memória do projeto no repositório: este diário, o [estado do projeto](estado-do-projeto.md) e a [auditoria de 03/12](auditorias/2026-12-03.md).
- `gh pr merge` passa a pedir confirmação no `.claude/settings.json`.
- O Victor liberou disco e memória (limpou o cache do Spotify e fechou programas), e o banco local voltou a subir.
- **Fatia 4 fechada** no PR #11:
  - migração da busca aplicada;
  - 334 testes de banco, 302 de lógica e 6 de fluxo;
  - prints tirados.
- **Revisão de privacidade da Fatia 4.** Achou que `publish_on`, visível pela API, revelava a cidade onde a pessoa mora e as viagens dela.
  - A migração `hide_publish_date` foi escrita, testada (345 testes) e aprovada pelo Victor. A hora do fim da viagem fica como está, por decisão dele.
  - Entrou também um teste de update direto na viagem de outra pessoa.
- Conferidos com a Fatia 4: o mapa com o MapLibre novo (#16) e as telas de erro e os cabeçalhos (#17).
- Criadas no roadmap as fatias curtas 4.1 (protótipos visuais), 4.2 (nuvem) e 4.3 ("Quero ir"). O ADR 0012 registra o e-mail pelo Resend.
- O merge pelo Claude foi bloqueado pelo Claude Code. O Victor fez os merges do #18 e do #15 na `main` e o do #16 na Fatia 4. A branch da Fatia 4 recebeu a `main` atualizada.
- **Fatia 4.1 começou** (PR #21, rascunho): a página `/prototipos` traz mapa, perfil e feed, com duas versões de cada, nos temas claro e escuro, no celular e no computador, e o carregamento no formato do conteúdo.
  - Fotos: decidido que são do Victor, de lugares de JF, reduzidas e sem metadados. O script `npm run fotos:prototipos` faz isso e foi testado com uma foto falsa com GPS.
  - A pasta das fotos ainda está vazia; os protótipos mostram o ícone da categoria no lugar da foto.
  - Três pontos dos protótipos não estão na visão: capa, bio e favoritos no perfil; "em alta" no feed; barra de navegação no computador. O Victor aprovou os três, que viraram tarefas nas Fatias 8 e 9.
  - A pedido do Victor, a lista da demonstração passou de 100 para 102 lugares: entraram a Praça Cívica da UFJF (praça) e a Via São Pedro (espaço esportivo, o trecho da Av. Pedro Henrique Krambeck usado para correr). As visitas fictícias foram sorteadas de novo. Agora o Victor sempre tem visitas no Mariano Procópio e nesses dois lugares, para as fotos dele aparecerem no perfil e no mapa.
- O app na porta 3000 do PC agora roda o build da Fatia 4.1, que é a Fatia 4 mais a página `/prototipos`.

## 03/12/2026

- Volta ao projeto depois de três semanas com a Fatia 4 parada.
- [Auditoria completa](auditorias/2026-12-03.md), com pesquisa de apps parecidos.
- Entrevista sobre agentes. As decisões estão no [estado do projeto](estado-do-projeto.md).
- Aprovada a migração que ordena a busca também pelas visitas públicas (commit na Fatia 4, PR #11).
- PRs dos problemas urgentes:
  - #16: Next 16.4.6, que corrige falhas de segurança;
  - #15: Dependabot sem saltos de versão grandes;
  - #17: cabeçalhos de segurança e telas de erro.
- Descoberto que a Vercel já estava ligada ao GitHub, com o preview protegido por login.

## Antes deste diário

A história está no `git log`, nos PRs #1 a #11 e no [roadmap](roadmap.md).

- Fatias 0 a 3 concluídas.
- Na Fatia 4, as migrações chegaram ao Supabase na nuvem. O envio da configuração foi recusado, porque o plano grátis não aceita os modelos de e-mail sem um serviço de e-mail próprio.

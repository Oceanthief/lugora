# Pesquisa: Viajantes App, concorrentes e a base de Juiz de Fora

**Data:** 22/12/2026. Pedido do Victor: olhar o site do Viajantes App, pesquisar o que outros apps fazem melhor (e o que as pessoas elogiam ou reclamam) e recapitular os lugares de Juiz de Fora que estão no Lugora. Nada aqui muda o roadmap: cada proposta só entra pela regra de promoção de [ideias-para-depois.md](../ideias-para-depois.md).

## 1. Viajantes App (viajantesapp.com.br)

### O que é

Não é um concorrente direto. É um **guia de ecoturismo** (cachoeiras, trilhas, pousadas, roteiros) com marketplace de parceiros, da Viajantes App Serviços Ltda. (Danilo e Brenda Queiroz, sul de Minas). O Lugora é um **diário pessoal de lugares** com mapa e lado social. Os dois se tocam em: cartão do lugar, fotos, "como chegar", informação prática e uso sem internet.

| Dado | Valor (22/12/2026) | Fonte |
| --- | --- | --- |
| Nota | 4,7 na App Store (646 avaliações) e 4,7 no Google Play (539 avaliações) | páginas das lojas |
| Cobertura declarada | "mais de 2.000 cachoeiras", "mais de 15 estados", "500 mil viajantes" (números do próprio site, não verificados) | App Store e blog |
| Preço | grátis; Plano Viajantes R$ 19,90/mês ou R$ 149,90/ano | App Store |
| Idiomas | pt, en, es, fr, de (conteúdo dos atrativos traduzido) | App Store |
| Site | SPA em React/Vite, renderizada só no navegador: o HTML chega vazio (`<div id="raiz">`), com título e descrição, smart banner da App Store (`apple-itunes-app`) e do Play | HTML da página |
| Blog | WordPress em subdomínio, posts por destino e por intenção de busca ("o que fazer em 3 dias em…", "cachoeiras mais buscadas em 2026") | blog.viajantesapp.com.br |

### O que o app oferece (pela descrição da loja e pelo blog)

- Cartão do atrativo com **fotos e vídeos reais, nível da trilha, distância e tempo de caminhada, tipo de acesso (carro comum ou 4x4), valores, estrutura, contatos, pet friendly, acessibilidade** e **"como chegar"** com rota traçada.
- **Modo offline:** o atrativo fica disponível sem internet depois que a pessoa o abriu no app.
- **Roteiros prontos** por destino e número de dias; pacotes com transporte, hospedagem e guia.
- **Comunidade:** fotos, relatos e chat; qualquer pessoa pode cadastrar um atrativo.
- **Benefícios em parceiros** liberados só perto do lugar (a resposta do desenvolvedor a uma avaliação cita "estar a 500 metros do local" para liberar o voucher).

### Lição mais importante: a reação ao paywall de dezembro

Em 23/11/2026 (versão 93.2.4) o app passou a cobrar pelas fotos, mapa, "como chegar" e trilhas de cada atrativo. As avaliações do Play registram a revolta ("passou a cobrar pelas informações dos pontos turísticos… extremamente triste e decepcionada"). Em 09/12/2026 (93.2.6) eles voltaram atrás: "Todos os atrativos agora são gratuitos… O Plano Viajantes fica com os roteiros prontos e os descontos". Duas semanas de paywall custaram a nota e a confiança.

**Para o Lugora:** o que a pessoa já registrou (visitas, fotos, mapa) nunca pode ficar atrás de assinatura. Se um dia houver plano pago, ele cobra por extras (livro impresso, listas de curadoria, estatísticas avançadas), nunca pelo diário.

### Outras reclamações e elogios no Play

- Reclamações: app que não abre depois de instalar ("não abre e não carrega nada"); falta de informação sobre o **estado das estradas** (alguns destinos só de 4x4).
- Elogios: "organizado", "pontua vários destinos mostrando o que tem em cada localidade", "casal simpático apresentando alternativas" (a história dos fundadores é parte do produto: há um vídeo "Nossa história").
- O desenvolvedor responde a quase todas as avaliações, com telefone de suporte, e promete "novidades semanais".

### O que vale copiar, adaptado (propostas, não decisões)

| # | Ideia | Encaixe no Lugora | Custo |
| --- | --- | --- | --- |
| V1 | **"Como chegar"** no cartão do lugar: um link que abre o Google Maps/Waze/Apple Maps com as coordenadas. Sem rota própria | Mapa (cartão do lugar) e futura `/lugar/[id]` | P: é um link `geo:`/URL, sem dependência |
| V2 | **Registrar sem internet** | Já é a ideia 1 de ideias-para-depois, aguardando a Fase 0 | G |
| V3 | **Atributos práticos do lugar** (pet friendly, acessível, ao ar livre, faixa de preço, horário) | Base de lugares; parte vem do Overture, parte seria colaborativa | M, e abre a porta para dado errado: precisa de regra de revisão como a D4 |
| V4 | **Página "Nossa história"/Sobre** com a história do projeto e o crédito dos dados | Fatia 10 já tem a página Sobre | P |
| V5 | **Blog/landing com SEO por cidade** ("lugares de Juiz de Fora registrados no Lugora") | Depois do beta; depende de visitas públicas | M |
| V6 | **Smart banner** da loja no site | Não se aplica: o Lugora é PWA. O equivalente é um aviso "Instalar" claro no celular | P |

## 2. Concorrentes e vizinhos: o que as pessoas elogiam e do que reclamam

Fontes: páginas das lojas, Trustpilot, Product Hunt, agregadores de avaliações e reportagens de 2026. As notas das lojas são altas em quase todos; as reclamações aparecem no Trustpilot e nas avaliações de 1 a 3 estrelas.

| App | O que faz | Elogiam | Reclamam | Lição para o Lugora |
| --- | --- | --- | --- | --- |
| **Polarsteps** (Trustpilot 4,8, ~3.400 avaliações) | Diário de viagem com rastreamento GPS e livro impresso | Facilidade; o livro impresso ("cores vibrantes") | Vídeos que travam; bateria; atendimento; impressão ruim de fotos de baixa qualidade; falta galeria de todas as fotos; pouco controle do layout | Memória vende (livro, retrospectiva), mas o diário tem de ficar leve. Uma **galeria de todas as minhas fotos** é pedido recorrente |
| **been** (Apparata) | Pinta países visitados | Design simples | Monetização "agressiva" depois de atualização; cidades e aeroportos pagos; países e regiões faltando (Essuatíni, ilhas gregas, províncias do Canadá); contagens erradas por continente; sem sincronia entre aparelhos | O mapa de países sozinho é commodity (já dito na visão). Contar certo (territórios, áreas em disputa) é diferencial de confiança, e o Lugora já tratou isso no ADR 0016 |
| **Pin Traveler** (4,7, ~9.700 avaliações) | Pinos em cidades e países, estatísticas, "VS Mode" com amigos | Pinos ilimitados grátis; estatísticas curiosas (lugar mais visitado, pino mais distante) | Limites antigos do plano grátis (50 pinos, sem fotos) | Estatísticas simples e divertidas no perfil custam pouco e são lembradas; comparar com amigos é gancho social sem feed |
| **Wanderlog** (App Store 4,9; Trustpilot 1,8) | Planejador de viagem colaborativo | Colaboração ao vivo; importar reservas | Cobrança da assinatura (US$ 39,99/ano) sentida como armadilha; travamentos ao adicionar lugares e rolar o mapa | Mapa que trava perde o usuário na hora. Avisar com clareza o que é pago |
| **Beli** (4,86, ~14.600 avaliações) | Ranking pessoal de restaurantes; nota de quem você segue | "Finalmente um jeito inteligente de avaliar"; listas de "quero ir"; recomendação pessoal | Ranking forçado por comparação (incomparáveis); exigir convidar amigos para liberar funções (~40% reclamam, estimativa de terceiros); notificações demais; "virou esporte competitivo" | Nota de quem você confia > média global (já é a tese do Lugora). **Nunca travar função atrás de convite** |
| **Foursquare Swarm** | Check-in com selos e moedas | Serve de "diário de onde fui", lembra lugares de anos atrás; amigos por perto | Rastreio que não para; recompensas esvaziadas; bloqueio de conta por check-in frequente; erro de fuso na hora da foto | A gamificação envelhece mal; o **histórico pessoal** é o que segura. Guardar a data da visita (e não a hora) evita o erro de fuso |
| **Google Maps (Linha do tempo)** | Histórico de locais | Automático | Passou a ficar só no aparelho (2024-2025): sem acesso pelo computador, sem sincronia, risco de perder tudo ao trocar de celular | Muita gente perdeu o "onde eu estive" automático. O Lugora é o lugar consciente para isso, e exportar os dados (Fatia 8) é argumento de confiança |

### Síntese: o que o mercado premia e pune

1. **Punido:** cobrar pelo que a pessoa já criou (Viajantes App, been, Wanderlog). **Premiado:** plano grátis generoso e paywall só em extras (Pin Traveler, Polarsteps).
2. **Punido:** travar função atrás de convite ou ranking forçado (Beli). **Premiado:** a nota de quem você segue.
3. **Punido:** mapa lento, app que não abre, vídeo que trava. O Lugora tem o risco do PC fraco mascarar lentidão: medir no celular do Victor, em 4G.
4. **Premiado:** o histórico pessoal pesquisável (Swarm, Timeline) e as estatísticas simples (Pin Traveler). A Fatia 8 (perfil e estatísticas) é a hora de acertar isso.
5. **Premiado:** a memória como produto (livro, retrospectiva anual). Já está na Fase 2/3 da visão; não antecipar.
6. **Punido:** contagem errada de países/regiões (been). O Lugora já decidiu o caso dos territórios; manter os testes.

### Pedidos que aparecem em mais de um app e que o Lugora ainda não tem

| Pedido | Onde está no Lugora | Sugestão |
| --- | --- | --- |
| Galeria de todas as fotos da pessoa | Não existe; a foto fica na visita e no cartão do mapa | Candidata à aba do perfil na Entrega 3 da Fatia 8, ou à Fase 2 (galeria do lugar, 7.7) |
| Editar e excluir uma visita | Ideia 4, aguardando | Com exportar e excluir conta prontos, é o próximo direito que falta na prática |
| Estatísticas: lugares, cidades, países, categoria mais visitada, "primeira vez em" | Parte na Fatia 8 (números do perfil) | Incluir 3 ou 4 números curiosos além dos totais; medir se são abertos |
| "Como chegar" | Não existe | V1 acima, custo P |
| Sem internet | Ideia 1 | Esperar a Fase 0 |

## 3. Recapitulação dos lugares de Juiz de Fora

### Duas camadas de dados

| Camada | Quantidade | Origem | Onde |
| --- | --- | --- | --- |
| **Base completa** (busca, "Perto de você", registro) | 19.419 lugares ativos de JF (4.365 visitáveis, 2.749 sensíveis, 270 residenciais), mais 219 países, 53 territórios e 93.539 cidades | Overture Maps, release **2026-10-21.0**, importada pelos pipelines | Banco `lugora-homologacao` (357 MB de 500 MB) |
| **Lista curada** (demonstração, protótipos e testes) | 102 lugares reais, com nomes corrigidos à mão | Overture + Meta, planilha do Victor; 2 acrescentados em 04/12 | `data/seed/lugares_jf_seed.csv` → `web/src/data/places.json` |

A base do Overture já está **duas releases atrás**: saíram a 2026-11-18.0 (lugares +2,1%, 90,3 milhões no mundo) e a **2026-12-16.0**. A atualização mensal é tarefa da Fatia 10; até lá, lugares abertos em novembro e dezembro não aparecem na busca, e o botão "Não achei o lugar" é o caminho.

### Os 102 lugares curados, por categoria

| Categoria | Qtd. | Lugares |
| --- | --- | --- |
| Restaurante | 20 | Assunta Forneria, Bistrô Quatro Estações, Brasador, Brasão, Chimarron, Choupana, Potência do Sul, Churrasqueira BBQ, Churrasqueira São Mateus, Japa Temaki, Lourdes Square, Milos, Picanha Pimenta e Pinga, Point Nobre, Caçarola, Cirola, Estação, Restaurante da Cris, Salsa Parrilla, Sartoni Steakhouse |
| Bar | 16 | Adega Bar de Vinhos, Aquarium Japa Pub, Bar Dias, Bar Du Buneco, Bar do Bené, Cabana do Celinho, Café Muzik, Clube da Gota, Experimental Container Bar, Maia Pub, Nosso Bar JF, Prost Pub, Studio B, São Bartolomeu, Varanda Dinner, Vero Vino |
| Café | 10 | Acallento, Bohème, Café Mulino (Centro), Café com Arte, Change Cacau e Café, Contemporânea JF, Giotti, Mr. Pina, Pedacinho do Céu, Santo Café |
| Pizzaria | 8 | Artezannale, Babbo Giabba, Dom Barone, Leve Pizza, Manollo, Tio Luigi, Tuc's, Vaporetto |
| Cervejaria | 6 | Barbante, Carioca do Brejo, Escola Mirante, Fathach, Golem, Württemberg |
| Hamburgueria | 6 | Broncs, Duka's, Gruta Burger & Beer, Ki Bocão, Sublime, Tazz |
| Padaria | 6 | Fábrica de Doces Brasil, Branca de Neve, Center Pão, Del Grano, Mais Pão, Pralis |
| Livraria | 5 | Academia do Livro, Arco-Íris, Flamingo, Internacional SBS, Museu do Disco |
| Museu | 5 | Mariano Procópio, Museu Dinâmico de Ciência e Tecnologia, Museu Ferroviário, MAMM (Murilo Mendes), Museu do Crédito Real |
| Parque | 5 | Jardim Botânico da UFJF, Mirante do Morro do Imperador, Parque Halfeld, Parque Municipal, Parque da Lajinha |
| Centro cultural | 4 | CCBM, Cine-Theatro Central, Sesc, Teatro Paschoal Carlos Magno |
| Doceria | 4 | Brownie da Fabi, Brasil Cacau, Havanna, Rosquinhas Bel Sabor |
| Sorveteria | 4 | Bom Clima, Mr Mix, Sol e Neve, DeliGeli |
| Cinema | 1 | UCI (Independência Shopping) |
| Praça | 1 | Praça Cívica da UFJF |
| Espaço esportivo | 1 | Via São Pedro |

**Leitura:** 80 dos 102 são comer e beber; só 11 são cultura e 7 são ar livre. Para o perfil, o mapa de JF e os protótipos, faltam praças (São Mateus, Antônio Carlos, da Estação), mirantes, o Morro do Cristo, a Catedral e o Parque Halfeld já está, mas a Rua Halfeld e a Galeria Pio X não. Vale ampliar a lista curada quando as fotos do Victor forem tiradas, porque são esses lugares que rendem foto no perfil.

### Conferência com notícias de 2026 (amostra, sem acesso ao banco)

| Lugar | Situação em 2026 | Está na base? |
| --- | --- | --- |
| Museu Mariano Procópio | Fechou pelas chuvas no início do ano; **reabriu em junho de 2026**; completou 105 anos com programação; visitas mediadas agendadas pela Fundação | Sim, na lista curada |
| Cine-Theatro Central | Em atividade (restaurado em 2014-2015; AVCB em 2022); nenhuma notícia de fechamento em 2026 | Sim |
| Rocket Pub | **Fechou em 03/01/2026** (anúncio nas redes) | Não está na lista curada; provavelmente está na base do Overture como ativo: candidato ao aviso "fechou de vez" quando houver usuários (regra dos 2 avisos) |
| Bar Alambique (Av. Brasil com Benjamin Constant) | **Interditado** pela prefeitura em julho de 2026 | Idem |
| Alfarr (casa de chá, premiada no JF Sabor), Buena Café y Bar, Copo Americano (Eldorado), Ipanema Bistrô | **Abertos em 2026**, citados pela Tribuna de Minas e pelo Zine Cultural | Fora da lista curada; na base só se já estavam no Overture de outubro |
| Comida di Buteco 2026 (40 bares) e Festival Botecar (26 bares, 11 a 13/12) | Listas públicas de bares ativos da cidade | Servem de amostra para testar a cobertura da base (como os 30 de 30 do diagnóstico) e de conteúdo para uma futura lista de curadoria |

Nada disso exige código agora. O que fica: (a) a base precisa da atualização mensal (Fatia 10); (b) a lista curada é boa para comer e beber e fraca em cultura e ar livre; (c) a Fase 0 vai medir a cobertura real, e os dois festivais dão uma amostra pronta.

## 4. Fontes

- Viajantes App: [App Store](https://apps.apple.com/br/app/viajantes-app/id1148316944), [Google Play](https://play.google.com/store/apps/details?id=app.nahora&hl=pt_BR), [blog](https://blog.viajantesapp.com.br/), [site](https://viajantesapp.com.br/).
- Polarsteps: [Trustpilot](https://www.trustpilot.com/review/polarsteps.com), [App Store](https://apps.apple.com/us/app/polarsteps/id947925763).
- been: [Google Play](https://play.google.com/store/apps/details?id=pro.brouwer.been), [App Store](https://apps.apple.com/gb/app/been/id680148327).
- Pin Traveler: [App Store](https://apps.apple.com/US/app/id1335839375), [Product Hunt](https://www.producthunt.com/products/pin-traveler/reviews).
- Wanderlog: [Trustpilot](https://trustpilot.com/review/wanderlog.com), [Product Hunt](https://www.producthunt.com/posts/wanderlog/reviews).
- Beli: [Boston Globe, 08/2026](https://www.bostonglobe.com/2026/08/04/lifestyle/beli-restaurant-rating-app/), [Daily Trojan, 01/2026](https://dailytrojan.com/2026/01/30/conspicuous-consumption-plagues-beli/), [Food Network](https://www.foodnetwork.com/fn-dish/news/beli-app-trend).
- Swarm: [App Store](https://apps.apple.com/us/app/foursquare-swarm-check-in-app/id870161082), [Fast Company](https://www.fastcompany.com/91628350/foursquare-swarm-infillion).
- Google Timeline: [ajuda do Google](https://support.google.com/maps/answer/14169818).
- Overture: [release notes](https://docs.overturemaps.org/blog/) (2026-10-21.0, 2026-11-18.0, 2026-12-16.0).
- Juiz de Fora: [Portal PJF, reabertura do Mapro](https://pjf.mg.gov.br/noticias/view.php?modo=link2&idnoticia2=89061), [Acessa, 105 anos](https://www.acessa.com/cidade/2026/06/332026-museu-mariano-procopio-em-juiz-de-fora-tem-programacao-especial-para-comemorar-105-anos.html), [Folha JF, Rocket Pub](https://folhajf.com.br/rocket-pub-anuncia-que-vai-fechar/), [Plox, Alambique](https://plox.com.br/noticia/24/07/2026/bar-alambique-interditado-juiz-fora), [Tribuna, premiados](https://tribunademinas.com.br/agenda-cultural/roteiros-jf/19-11-2026/de-cafeterias-a-cervejarias-conheca-estabelecimentos-premiados-em-juiz-de-fora.html), [Tribuna, Comida di Buteco 2026](https://tribunademinas.com.br/noticias/cultura/10-04-2026/comida-di-buteco-2026-juiz-de-fora.html), [Folha JF, Botecar](https://folhajf.com.br/festival-botecar-2026-26-bares-juiz-de-fora/), [Zine Cultural, novos bares](https://zinecultural.com/blog/novos-bares-em-juiz-de-fora), [Itatiaia, Cine-Theatro Central](https://www.itatiaia.com.br/juizdefora/o-publico-e-artista-cine-theatro-central-completa-96-anos-de-historia/).

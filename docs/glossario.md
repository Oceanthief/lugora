# Glossário: documento → código

O documento de visão usa nomes em português. O código e o banco usam inglês (ADR 0003). Esta tabela é a ponte entre os dois: siga estes nomes, e quando surgir um conceito novo, adicione aqui antes de criar a tabela ou o tipo.

## Tabelas

| Documento | Tabela | Observação |
| --- | --- | --- |
| Usuário | `profiles` | 1 para 1 com `auth.users` (Supabase Auth); só campos que outros podem ver |
| Usuário (dados privados) | `profiles_private` | cidade de residência e configurações; só o dono lê (o RLS protege linhas, não colunas) |
| Consentimento | `consents` | um registro por finalidade e versão da política |
| País | `countries` | inclui territórios (`is_territory`), sem contorno no banco (ADR 0015); o território conta como país à parte (ADR 0016) |
| Área em disputa | `isDisputedArea` (app) | país da base com código `X?` que não é território nem o Kosovo; conta como cidade, mas não como país (ADR 0016) |
| Cidade | `cities` | ponto para o mapa (`location`); contorno (`boundary`) só nas do Brasil (ADR 0015) |
| Lugar | `places` | |
| Visita | `visits` | o coração do produto |
| Foto | `photos` | sem metadados. Os arquivos ficam na pasta `photos` do Storage, em `path` e `thumbnail_path` (a miniatura), calculados pelo banco |
| Tag / VisitaTag | `tags` / `visit_tags` | ocasiões, temas e atributos |
| CidadeMarcada | `marked_cities` | "já estive", sem lugar; só o dono lê |
| Viagem / ViagemParticipante | `trips` / `trip_members` | |
| Lista / ItemLista | `lists` / `list_items` | "Quero ir" e curadoria |
| Seguir | `follows` | |
| Convite | `invites` | |
| Denúncia | `content_reports` | moderação de conteúdo |
| Sinalização | `place_flags` | "fechou", "categoria errada" etc. (D2). Na tela, "Informar problema" e "aviso". `status`: `pending`, `confirmed` (mudou o lugar) ou `canceled` (houve visita depois). `source`: `user` (uma pessoa, com `user_id`) ou `import` (o pipeline, sem pessoa, só "fechou de vez"; ADR 0021) |
| Revisão de lugares | `private.place_reviews` | view fora da API, com o que espera a moderação da Fase 2 |
| CategoriaMapa | `category_map` | D3 e D5 |
| ImportacaoOverture | `overture_imports` | uma linha por atualização: a carga inicial (`importar_lugares.py`) e cada mês (`atualizar_lugares.py`) |
| Evento | `events` | métricas do produto |
| Parâmetro | `app_parameters` | limiares configuráveis |

## Campos principais

| Documento | Código | Valores |
| --- | --- | --- |
| cidade_residencia_id | `home_city_id` | privado, em `profiles_private` |
| confirmou_18_em | `age_confirmed_at` | |
| visibilidade_padrao | `default_visibility` | em `profiles_private`; padrão `public` (Fatia 4) |
| mostrar_cidade (9.3) | `show_home_city` | padrão `false` |
| mostrar_sequencia | `show_streak` | |
| nivel_confianca | `trust_level` | derivado (D6) |
| finalidade / versao_politica / aceito | `purpose` / `policy_version` / `granted` | `essential`, `precise_location`, `emails`, `analytics` |
| nome (usuário) | `name` | 1 a 80 caracteres |
| username | `username` | o @: 3 a 30 caracteres, com minúsculas, números e `_` |
| codigo_iso | `iso_code` | duas letras maiúsculas (`BR`); áreas em disputa usam `X?` do Overture (ADR 0008 e 0016) |
| geometria (país, cidade) | `boundary` | `geography(MultiPolygon, 4326)` |
| fonte (cidade) | `source` | `overture` |
| destaque (cidade) | `prominence` | 0 a 100, do Overture: ordena a busca do mundo (ADR 0015) |
| ano (cidade marcada) | `visited_year` | opcional |
| chave / valor / descricao (parâmetro) | `key` / `value` / `description` | `value` em `jsonb` |
| ponto | `location` | `geography(Point, 4326)` |
| categoria_overture | `overture_category` | |
| categoria_lugora | `category` | veja "Categorias de lugar"; `residential` vem da limpeza pelo nome (D3) |
| grupo (categoria) | `category_group` | `food_and_drink`, `culture`, `outdoors`, `sports`, `leisure_shopping`, `lodging`, `religion`, `health`, `other_sensitive` |
| outros nomes | `other_names` | em `places`, nomes de registros mesclados; em `cities`, o nome em outras línguas, separado por `;`. Só para a busca; fora da tabela da seção 8 (D1) |
| nome normalizado | `search_name` | sem acentos, em minúsculas e sem pontuação; vem de `name` e `other_names`, calculado pelo Postgres em `places` e por um gatilho em `cities` |
| executada_em | `ran_at` | em `overture_imports` |
| adicionados / removidos / alterados / reconciliados / sinalizados | `added` / `removed` / `changed` / `reconciled` / `flagged` | em `overture_imports` |
| mesclados / em revisão / não visitáveis | `merged` / `in_review` / `not_visitable` | em `overture_imports`; fora da tabela da seção 8, para a prova de cada importação |
| release anterior / origem / confirmados | `previous_release` / `source` / `attached` | em `overture_imports`: com que release comparou, se leu o `changelog` ou o `snapshot` inteiro, e quantos lugares criados por pessoas ganharam GERS (D6) |
| categoria_corrigida | `category_override` | tem prioridade (D3) |
| confianca | `confidence` | 0 a 1 |
| fontes | `sources` | |
| id_externo / ids_externos | `gers_id` / `merged_gers_ids` | GERS do Overture; em `cities`, é o `division_id` da divisão |
| endereco | `address` | |
| cep | `postal_code` | fora da tabela da seção 8; incluído por decisão do Victor (importação de JF, 2026-11) |
| estado_regiao (cidade) | `state` | UF no Brasil |
| status (lugar) | `status` | `active`, `pending`, `closed`, `merged` |
| mesclado_em_id | `merged_into_id` | |
| verificado / verificado_por | `is_verified` / `verified_by` | `is_verified` não é coluna: as buscas o calculam (`status` diferente de `pending`, ou com confirmação). `verified_by` vale `gps`, `trusted_user` ou `import` e não sai pela API (ADR 0014) |
| confirmação da segunda pessoa | `place_confirmations` | só aparece quando a visita dela e a de quem criou podem aparecer (`effective_at`) (ADR 0014) |
| visível a partir de (lugar) | `visible_at` | quando o lugar criado pelo app aparece para os outros; não sai pela API (ADR 0014) |
| criado_por (lugar) | `created_by` | não sai pela API: diria quem estava onde (ADR 0014) |
| origem_criacao | `origin` | `overture`, `user` |
| data_visita | `visited_on` | `date`, sem hora |
| nota | `rating` | 0,5 a 5, passo 0,5 |
| comentario | `comment` | |
| eh_morador | `is_resident` | gravado no momento da visita; não sai pela API (revela onde a pessoa mora) |
| viagem_id | `trip_id` | não sai pela API, pelo mesmo motivo |
| visibilidade | `visibility` | `public`, `followers`, `private` ("só eu") |
| publicar_em | `publish_at` | não sai pela API, porque revela a hora do registro |
| data de publicação | `publish_on` | só a data de `publish_at`, no horário de Brasília; é o que a API mostra |
| data_fim / status (viagem) | `closes_at` | a viagem está aberta enquanto `closes_at` está no futuro; título e data de início ficam para depois |
| status (seguir) | `status` | `active`, `pending` (pedido ainda não aceito) |
| nome / ativa (etiqueta) | `id` / `is_active` | `id` é o código (`with_friends`); o texto da tela fica em `pt-BR.ts` |
| verificada (visita) | `is_location_verified` | |
| status (visita) | `completeness` | `quick`, `complete` |
| mostrar_na_galeria | `show_in_gallery` | consentimento por foto (7.7) |
| texto_alternativo | `alt_text` | |
| ordem (foto) | `position` | a próxima posição livre na visita, posta pelo banco |
| tipo (tag) | `kind` | `occasion`, `theme`, `attribute` |
| tipo (lista) | `kind` | `want_to_go`, `curated` |
| link_origem | `source_url` | "onde eu vi" |
| seguidor_id / seguido_id | `follower_id` / `followee_id` | |
| usuario_id | `user_id` | dono da visita, da lista etc. |
| tipo (sinalização) | `kind` | `closed_permanently`, `closed_temporarily`, `moved`, `wrong_category`, `duplicate`, `not_exists` |
| visitavel / sensivel | `is_visitable` / `is_sensitive` | |

## Direitos do titular (seção 9.1)

| Documento | Código | Observação |
| --- | --- | --- |
| Exportar meus dados | `export_my_data()` e `GET /api/meus-dados` | um arquivo JSON com tudo o que é da pessoa; as fotos vêm como links que valem por 24 horas (ADR 0018) |
| Excluir conta | `delete_my_account(@)` | só depois que os arquivos listados por `my_photo_files()` saem do Storage (ADR 0018) |
| Dar ou retirar um consentimento | `set_consent(finalidade, aceito)` | grava a resposta na versão atual da política |

## Perfil público (seção 9.3)

| Documento | Código | Observação |
| --- | --- | --- |
| Outra pessoa pode ver esta visita? | `private.visit_visible_to_viewer(dona, visibilidade, publicada_em)` | a regra que a política de `visits` e os agregados do perfil dividem (ADR 0019) |
| Números do perfil de alguém | `profile_summary(@)` | só com as visitas que quem chama pode ver; a cidade de residência só com `show_home_city` |
| Mapa do perfil de alguém | `profile_map(@)` | uma linha por cidade, com o ponto da cidade e os lugares distintos; nunca os lugares |
| Mínimo de visitas do eixo Onde | `profile_axis_min_visits` | em `app_parameters`; começa em 10 (seção 7.12) |
| @ reservados | `profiles_username_reserved` | `completar`, `ja-estive`, `favoritos`, `seguindo` e `seguidores`, que já são endereços do perfil |

## Visual do perfil (identidade.md, Perfil)

| Documento | Código | Observação |
| --- | --- | --- |
| Bio | `profiles.bio` | até 160 caracteres, opcional; quem está logado lê |
| Lugar favorito | `favorite_places` | até `profile_max_favorites` (4) por pessoa, com a posição; só lugar visitado; outra pessoa vê o favorito se puder ver alguma visita ao lugar |
| Trocar os favoritos | `set_favorite_places(lugares)` | a lista inteira, na ordem, de uma vez |
| Capa do perfil | (app) | a foto do primeiro favorito, para quem pode ver essa foto; sem foto, faixa de cor |
| Diário | (app) | as visitas por mês, com a primeira foto de cada uma |
| Selo "1º a registrar" | `first_to_register_visits(@)` | a primeira visita registrada no Lugora a cada lugar; só nas visitas que quem chama pode ver (seção 7.2, teste 9) |

## Seguir (seção 7.13)

| Documento | Código | Observação |
| --- | --- | --- |
| Perfil privado | `profiles.is_private` | seguir exige aprovação; a visita pública continua pública (decisão de 23/12/2026) |
| Pedido para seguir | `follows.status = 'pending'` | decidido pelo gatilho `private.set_follow_status`, nunca pela API; não libera nada |
| Aceitar o pedido | `update follows set status = 'active'` | só quem é seguida, só de pendente para aceito; ao abrir o perfil, `private.accept_pending_follows` aceita os que esperavam |
| Deixar de seguir, cancelar o pedido, recusar, tirar a seguidora | `delete from follows` | quem segue ou quem é seguida |
| Números de seguir | `follow_counts(@)` | seguidores e seguindo, só relações aceitas; aparecem para todo mundo |
| Listas de quem segue e de seguidores | `/perfil/seguindo`, `/perfil/seguidores` | só a própria pessoa vê (política `follows_select_own`) |
| Encontrar pessoas | (app, no Feed) | pelo nome ou pelo @, até 10 resultados |

## Feed e "Em alta" (seção 7.13; decisão de 04/12/2026)

| Documento | Código | Observação |
| --- | --- | --- |
| Feed | `feed_visits` | view com `security_invoker`: as visitas de quem a pessoa segue, pela política de `visits`; sem as próprias; sem a data de publicação |
| Página do feed | `feed_page_size` | em `app_parameters`; 20; "Carregar mais" pede a próxima (`?mais=2`) |
| Em alta na cidade | `trending_places()` | lugares da cidade de residência de quem chama com mais pessoas diferentes em visitas públicas já publicadas na janela; com a foto de uma visita pública |
| Janela, mínimo e tamanho do Em alta | `trending_window_days`, `trending_min_people`, `trending_max_places` | em `app_parameters`; 28 dias, 2 pessoas, 8 lugares |
| Seus últimos lugares | (app, coluna do computador) | as últimas visitas da própria pessoa |
| Foto visível | `photos_select_visible` | quem pode ver a visita vê as fotos dela; o Storage segue a mesma regra |

## Bloquear e denunciar (seção 7.13)

| Documento | Código | Observação |
| --- | --- | --- |
| Bloquear | `blocks` | `blocker_id` é sempre quem está logado; só quem bloqueou vê a própria lista; bloquear apaga o seguir nos dois sentidos (`private.undo_follows_on_block`) |
| Bloqueio em mão dupla | `private.is_blocked_between(a, b)` | verdadeiro se qualquer um dos dois bloqueou o outro; usada na política de `profiles` e nas funções que mostram visitas, números e o selo (decisão de 23/12/2026) |
| Pessoas bloqueadas | `my_blocked_people()` | nome e @ de quem a pessoa bloqueou; a política de `profiles` esconderia esses perfis dela, por isso é uma função com privilégio |
| Desbloquear | `delete from blocks` | só devolve a visibilidade; o seguir não volta sozinho |
| Denunciar | `content_reports` | `target_type` em `profile`, `visit`, `photo`; `reason` em `spam`, `offensive`, `private_info`, `other`; sem texto livre; uma denúncia por pessoa e alvo |
| Quem denunciou vê | `content_reports_select_own` | só o alvo e o motivo; `status` e as datas ficam com o Victor, no Studio |
| Alvo da denúncia | `private.check_report_target` | gatilho: só o que a pessoa vê, e nunca o que é dela |

## Eventos (seção 12)

| Documento | Código |
| --- | --- |
| cadastro_concluido | `signup_completed` |
| visita_registrada | `visit_created` |
| visita_completada | `visit_completed` |
| foto_adicionada | `photo_added` |
| cidade_marcada | `city_marked` |
| lugar_criado / lugar_verificado / lugar_mesclado | `place_created` / `place_verified` / `place_merged` |
| mapa_visualizado / mapa_compartilhado | `map_viewed` / `map_shared` |
| quero_ir_adicionado | `want_to_go_added` |
| lugar_sinalizado / categoria_corrigida | `place_flagged` / `category_corrected` |
| galeria_visualizada / foto_denunciada | `gallery_viewed` / `photo_reported` |
| seguiu_usuario | `user_followed` |
| convite_enviado / convite_aceito | `invite_sent` / `invite_accepted` |
| Evento de tela | `track_event(nome)`: só `map_viewed`, `map_shared` e `gallery_viewed`; os outros nascem por gatilho (`private.record_event`, ADR 0020) |
| Pessoa do evento | `events.user_id`: só com o consentimento `analytics` na hora (`private.event_user`); sem ele, vazio |
| Agregado semanal | `private.weekly_metrics`: fora da API; cadastros, pessoas ativas, visitas, fotos, lugares criados, seguir |

## Categorias de lugar

Lista única em `web/src/lib/categories.ts`; ícones em `web/src/lib/category-icons.ts`. O grupo segue a D3 (seção 7.2).

| Interface | Código | Grupo (D3) |
| --- | --- | --- |
| Café | `cafe` | Comer e beber |
| Bar | `bar` | Comer e beber |
| Restaurante | `restaurant` | Comer e beber |
| Padaria | `bakery` | Comer e beber |
| Sorveteria | `ice_cream` | Comer e beber |
| Pizzaria | `pizzeria` | Comer e beber |
| Hamburgueria | `burger` | Comer e beber |
| Cervejaria | `brewery` | Comer e beber |
| Doceria | `dessert_shop` | Comer e beber |
| Livraria | `bookstore` | Passeio e compras |
| Museu | `museum` | Cultura |
| Centro cultural | `cultural_center` | Cultura |
| Cinema | `cinema` | Cultura |
| Parque | `park` | Ar livre |
| Lanchonete | `casual_eatery` | Comer e beber |
| Fast food | `fast_food` | Comer e beber |
| Casa de sucos | `juice_bar` | Comer e beber |
| Galeria de arte | `art_gallery` | Cultura |
| Biblioteca | `library` | Cultura |
| Teatro | `theater` | Cultura |
| Monumento | `monument` | Cultura |
| Local histórico | `historic_site` | Cultura |
| Praça | `plaza` | Ar livre |
| Jardim | `garden` | Ar livre |
| Reserva natural | `nature_reserve` | Ar livre |
| Cachoeira | `waterfall` | Ar livre |
| Lago | `lake` | Ar livre |
| Zoológico | `zoo` | Ar livre |
| Pista de skate | `skate_park` | Ar livre |
| Parque para cães | `dog_park` | Ar livre |
| Estádio | `stadium` | Esporte |
| Academia | `gym` | Esporte |
| Estúdio de ginástica | `fitness_studio` | Esporte |
| Espaço esportivo | `sports_facility` | Esporte |
| Piscina | `swimming_pool` | Esporte |
| Shopping | `shopping_mall` | Passeio e compras |
| Artesanato e hobby | `craft_store` | Passeio e compras |
| Parque de diversões | `amusement_park` | Passeio e compras |
| Hotel | `hotel` | Hospedagem |
| Hospedagem | `lodging` | Hospedagem |
| Local de culto | `place_of_worship` | Religião (sensível, D5) |
| Organização religiosa | `religious_organization` | Religião (sensível, D5) |
| Hospital | `hospital` | Saúde (sensível, D5) |
| Dentista | `dental_clinic` | Saúde (sensível, D5) |
| Saúde | `health_care` | Saúde (sensível, D5) |
| Residencial | `residential` | Nenhum: não visitável (D3) |

Só no banco, sem ícone nem nome na tela: `labor_union`, `political_organization`, `adult_entertainment` e `psychic_advising`, do grupo `other_sensitive` (sensíveis, ADR 0010).

## Rotas do app (português, porque são interface)

`/mapa` · `/feed` · `/registrar` · `/quero-ir` · `/perfil` · `/perfil/ja-estive` · `/perfil/completar` · `/perfil/favoritos` · `/perfil/seguindo` · `/perfil/seguidores` · `/perfil/[username]` · `/lugar/[id]` · `/configuracoes` · `/conta-excluida` · `/entrar` · `/cadastro` · `/cadastro/ja-estive` · `/privacidade` · `/termos` · `/sobre` · `/estilos` (temporária, Fatia 1)

## Termos da interface

Visita · Lugar · Quero ir · Minha cidade · Viagens · Só eu · Seguidores · Pública · Já estive · Não verificado · Fechado

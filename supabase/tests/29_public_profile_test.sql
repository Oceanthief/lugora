-- O perfil de outra pessoa (Fatia 8, Entrega 2; seção 9.3): números e mapa só com as visitas que quem
-- vê pode ver, sem a cidade de residência (a não ser que a dona a mostre), e a mesma regra de
-- visibilidade na política de visits e nos agregados.
begin;
select plan(27);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),   -- a dona do perfil
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com'),   -- desconhecida
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c@example.com'),   -- segue A, pedido aceito
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'd@example.com'),   -- pediu para seguir A, sem resposta
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'e@example.com');   -- entrou, mas não concluiu o cadastro

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 4,4 4,4 0,0 0)))'),
  -- Área em disputa: conta como cidade, não como país (ADR 0016).
  ('99999999-0000-4000-8000-000000000009', 'Área de Teste', 'XW', 'SRID=4326;MULTIPOLYGON(((10 10,10 11,11 11,11 10,10 10)))');

insert into public.cities (id, name, state, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Casa', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-home-city'),
  ('99999999-0000-4000-8000-000000000002', 'Cidade Distante', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((2 2,2 3,3 3,3 2,2 2)))', 'test-far-city'),
  ('99999999-0000-4000-8000-000000000003', 'Aldeia em Disputa', null, '99999999-0000-4000-8000-000000000009', 'SRID=4326;MULTIPOLYGON(((10 10,10 11,11 11,11 10,10 10)))', 'test-disputed-city');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000001', now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '99999999-0000-4000-8000-000000000001', now()),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '99999999-0000-4000-8000-000000000002', now()),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '99999999-0000-4000-8000-000000000002', now());

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Pessoa C', 'teste_c'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Pessoa D', 'teste_d');

insert into public.follows (follower_id, followee_id, status) values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'active'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'pending');

insert into public.places (id, name, location, city_id, category, is_visitable, is_sensitive, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.25 0.75)', '99999999-0000-4000-8000-000000000001', 'casual_eatery', true, false, 'test-snack'),
  ('88888888-0000-4000-8000-000000000002', 'Hospital de Teste', 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', 'hospital', false, true, 'test-hospital'),
  ('88888888-0000-4000-8000-000000000003', 'Café Distante', 'SRID=4326;POINT(2.5 2.5)', '99999999-0000-4000-8000-000000000002', 'cafe', true, false, 'test-far-cafe'),
  ('88888888-0000-4000-8000-000000000004', 'Praça da Aldeia', 'SRID=4326;POINT(10.5 10.5)', '99999999-0000-4000-8000-000000000003', 'plaza', true, false, 'test-disputed-plaza');

-- As visitas de A. O gatilho calcula is_resident e publish_at; aqui, fora da API, a data de publicação
-- é ajustada para o teste não depender do relógio.
insert into public.visits (id, user_id, place_id, visited_on, rating, visibility) values
  ('77777777-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 10, 4, 'public'),
  ('77777777-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 3, 4.5, 'public'),
  ('77777777-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000002', current_date - 2, 3, 'private'),
  ('77777777-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000003', current_date - 5, 5, 'followers'),
  ('77777777-0000-4000-8000-000000000005', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date, 2, 'public'),
  ('77777777-0000-4000-8000-000000000006', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000004', current_date - 7, 3.5, 'public');

update public.visits set publish_at = now() - interval '1 day' where id <> '77777777-0000-4000-8000-000000000005';
-- A quinta ainda não apareceu para os outros (seção 7.5).
update public.visits set publish_at = now() + interval '1 day' where id = '77777777-0000-4000-8000-000000000005';

select is(
  (select (value #>> '{}')::int from public.app_parameters where key = 'profile_axis_min_visits'),
  10,
  'o mínimo de visitas do eixo Onde é parâmetro do banco, começando em 10'
);

-- Visitante sem login não chama as funções; uma sessão sem identidade não recebe nada
set local role anon;
select throws_ok($$ select * from public.profile_summary('teste_a') $$, '42501', null, 'sem login, o perfil nem pode ser pedido');
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated"}';
select is_empty($$ select * from public.profile_map('teste_a') $$, 'uma sessão sem identidade não recebe o mapa de ninguém');

-- E entrou, mas não concluiu o cadastro (18+)
set local role authenticated;
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';
select is_empty($$ select * from public.profile_summary('teste_a') $$, 'sem o cadastro concluído, o perfil não devolve nada');
select is_empty($$ select * from public.profile_map('teste_a') $$, 'sem o cadastro concluído, o mapa não devolve nada');

-- B, desconhecida: só as visitas públicas já publicadas
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select results_eq(
  $$ select name, username, home_city_name, home_city_state, countries, cities, places, visits, travel_visits from public.profile_summary('teste_a') $$,
  $$ values ('Pessoa A', 'teste_a', null::text, null::text, 1, 2, 2, 3, 1) $$,
  'teste 1 e 9.3: para a desconhecida, só as visitas públicas e já publicadas contam; a cidade de residência não aparece'
);
select is(
  (select countries from public.profile_summary('teste_a')),
  1,
  'a área em disputa conta como cidade, mas não como país (ADR 0016)'
);
select set_eq(
  $$ select name, country_code, places from public.profile_map('teste_a') $$,
  $$ values ('Cidade de Casa', 'ZZ', 1), ('Aldeia em Disputa', 'XW', 1) $$,
  'teste 7: o mapa público tem só cidades com visita visível, com os lugares distintos de cada uma'
);
select results_eq(
  $$ select round(latitude::numeric, 2), round(longitude::numeric, 2) from public.profile_map('teste_a') where name = 'Cidade de Casa' $$,
  $$ values (0.50, 0.50) $$,
  'o ponto do mapa é o da cidade, nunca o do lugar'
);
select is_empty($$ select * from public.profile_summary('ninguem') $$, 'um @ que não existe não devolve nada');
select is_empty($$ select * from public.profile_map('ninguem') $$, 'um @ que não existe não tem mapa');

-- D pediu para seguir, mas A ainda não aceitou: vê o mesmo que B
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';
select results_eq(
  $$ select countries, cities, places, visits, travel_visits from public.profile_summary('teste_a') $$,
  $$ values (1, 2, 2, 3, 1) $$,
  'teste 3: o pedido de seguir sem resposta não libera as visitas "seguidores"'
);

-- C segue A: vê também as visitas "seguidores"
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select results_eq(
  $$ select countries, cities, places, visits, travel_visits from public.profile_summary('teste_a') $$,
  $$ values (1, 3, 3, 4, 2) $$,
  'teste 3: quem segue, com o pedido aceito, conta também as visitas "seguidores"'
);
select set_eq(
  $$ select name, places from public.profile_map('teste_a') $$,
  $$ values ('Cidade de Casa', 1), ('Cidade Distante', 1), ('Aldeia em Disputa', 1) $$,
  'o mapa de quem segue ganha a cidade da visita "seguidores"'
);
select is(
  (select visits from public.profile_summary('teste_a')),
  4,
  'teste 4: a visita com data de publicação no futuro não conta nem para quem segue'
);

-- A olha o próprio @: vê a visão dos outros, não a completa
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select results_eq(
  $$ select countries, cities, places, visits, travel_visits from public.profile_summary('teste_a') $$,
  $$ values (1, 2, 2, 3, 1) $$,
  '"ver como os outros veem": para a própria dona, a função mostra a visão de uma desconhecida'
);
select is((select count(*)::int from public.visits), 6, 'pela API, a dona continua vendo todas as suas visitas');

-- "Mostrar minha cidade" ligado: a cidade aparece para os outros
reset role;
update public.profiles_private set show_home_city = true where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select results_eq(
  $$ select home_city_name, home_city_state from public.profile_summary('teste_a') $$,
  $$ values ('Cidade de Casa', 'TT') $$,
  'com "mostrar minha cidade" ligado, o nome da cidade aparece para os outros'
);

-- A função que a política e os agregados dividem não devolve nenhuma linha de dado, e as colunas
-- escondidas continuam escondidas.
select throws_ok($$ select publish_at from public.visits $$, '42501', null, 'a hora da publicação continua fora da API');
select is(
  (select count(*)::int from (select * from public.profile_summary('teste_a')) as linhas),
  1,
  'o perfil devolve uma linha só, com números somados'
);
-- A política de visits e a função usam a mesma regra: o que C vê pela API é o que a função libera.
reset role;
create temporary table pela_api (id uuid primary key);
grant select, insert on pela_api to authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
insert into pela_api select id from public.visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
reset role;
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select set_eq(
  $$ select id from pela_api $$,
  $$ select id from public.visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
       and private.visit_visible_to_viewer(user_id, visibility, publish_at) $$,
  'a política de leitura de visits e a função dos agregados concordam, visita por visita'
);
select is((select count(*)::int from pela_api), 4, 'C vê pela API as 4 visitas que pode ver');

-- A função dos agregados não é um atalho para a hora nem para o lugar
select is_empty(
  $$ select column_name from information_schema.columns
     where table_schema = 'public' and table_name in ('profile_summary', 'profile_map') $$,
  'as funções não criam tabela nem view no public'
);
select is(
  (select pg_catalog.pg_get_function_result('public.profile_map(text)'::regprocedure) ~ 'place_id')::boolean,
  false,
  'o mapa público não devolve identificador de lugar'
);

-- Os @ que são endereços do perfil não podem ser de ninguém
select throws_ok(
  $$ insert into public.profiles (id, name, username) values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Pessoa E', 'completar') $$,
  '23514', null, 'o @ "completar" é reservado: já é um endereço do perfil'
);
select throws_ok(
  $$ insert into public.profiles (id, name, username) values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Pessoa E', 'ja-estive') $$,
  '23514', null, 'o @ "ja-estive" é reservado'
);
select lives_ok(
  $$ insert into public.profiles (id, name, username) values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Pessoa E', 'completar2') $$,
  'um @ parecido, mas diferente, continua livre'
);

select * from finish();
rollback;

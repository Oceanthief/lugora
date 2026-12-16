-- "Já estive" (seção 7.4, Fatia 6): as cidades marcadas são privadas. Só a própria pessoa vê, marca,
-- muda o ano e desmarca. A busca alcança o mundo inteiro, e o contorno continua fora da API.
begin;
select plan(44);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com');

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))');
insert into public.countries (id, name, iso_code, is_territory) values
  ('99999999-0000-4000-8000-00000000000a', 'Ilha de Teste', 'ZY', true);

insert into public.cities (id, name, state, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Casa', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-home-city');

-- Cidades do exterior: só o ponto.
insert into public.cities (id, name, other_names, state, country_id, location, prominence, gers_id) values
  ('99999999-0000-4000-8000-000000000002', 'Zzlondres', 'Zzlondon;Vila Zzlondina', null, '99999999-0000-4000-8000-000000000000', 'SRID=4326;POINT(-0.1 51.5)', 99, 'test-london'),
  ('99999999-0000-4000-8000-000000000003', 'Zzlondon', null, 'Ontário', '99999999-0000-4000-8000-000000000000', 'SRID=4326;POINT(-81.2 42.9)', 70, 'test-london-2'),
  ('99999999-0000-4000-8000-000000000004', 'Zzlondonderry', null, null, '99999999-0000-4000-8000-000000000000', 'SRID=4326;POINT(-7.3 55)', 80, 'test-derry'),
  ('99999999-0000-4000-8000-000000000005', 'Porto Zzilha', null, null, '99999999-0000-4000-8000-00000000000a', 'SRID=4326;POINT(-70 12.5)', 50, 'test-island');

insert into public.cities (name, country_id, location, gers_id)
select 'Limite Yyteste ' || n, '99999999-0000-4000-8000-000000000000', 'SRID=4326;POINT(1 1)', 'test-limite-' || n
from generate_series(1, 12) as n;

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000001', now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '99999999-0000-4000-8000-000000000001', now());

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b');

-- O ponto e o contorno
select ok(
  (select extensions.ST_Covers(boundary, location) from public.cities where gers_id = 'test-home-city'),
  'sem um ponto escolhido, a cidade ganha um dentro do contorno'
);
select is(
  (select extensions.ST_Y(location::extensions.geometry)::numeric from public.cities where gers_id = 'test-london'),
  51.5,
  'com um ponto escolhido, vale ele'
);
select throws_ok(
  $$ insert into public.cities (name, country_id, gers_id) values ('Sem lugar', '99999999-0000-4000-8000-000000000000', 'test-nowhere') $$,
  '23502', null,
  'cidade sem ponto e sem contorno não entra'
);
select throws_ok(
  $$ insert into public.countries (name, iso_code) values ('País sem contorno', 'ZX') $$,
  '23514', null,
  'só território pode ficar sem contorno'
);
select lives_ok(
  $$ update public.cities set name = 'Zzlondres Nova' where gers_id = 'test-london' $$,
  'o nome da cidade pode ser corrigido pela carga'
);
select is(
  (select search_name from public.cities where gers_id = 'test-london'),
  'zzlondres nova zzlondon vila zzlondina',
  'o texto da busca acompanha o nome'
);
update public.cities set name = 'Zzlondres' where gers_id = 'test-london';

-- A busca do mundo
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

select results_eq(
  $$ select name, state, country_code, country_name from public.search_world_cities('zzlondres') $$,
  $$ values ('Zzlondres', null, 'ZZ', 'Terra de Teste') $$,
  'acha pelo nome em português, com o país'
);
select results_eq(
  $$ select name from public.search_world_cities('ZZLondon') $$,
  $$ values ('Zzlondres'), ('Zzlondon'), ('Zzlondonderry') $$,
  'acha pelo nome na outra língua: primeiro os nomes exatos, da mais conhecida para a menos'
);
select results_eq(
  $$ select name, country_code from public.search_world_cities('zzilha') $$,
  $$ values ('Porto Zzilha', 'ZY') $$,
  'acha por qualquer palavra do nome, também em território'
);
select is_empty($$ select id from public.search_world_cities('zlondres') $$, 'não acha por um pedaço no meio da palavra');
select is_empty($$ select id from public.search_world_cities('z') $$, 'uma letra só não busca');
select is_empty($$ select id from public.search_world_cities('  ') $$, 'só espaços não busca');
select is_empty($$ select id from public.search_world_cities(null) $$, 'busca vazia não devolve nada');
select is_empty($$ select id from public.search_world_cities('%%') $$, '% não funciona como curinga');
select is(
  (select count(*)::int from public.search_world_cities('limite yyteste')),
  10,
  'a busca devolve no máximo 10 cidades'
);
select throws_ok($$ select boundary from public.cities $$, '42501', null, 'o contorno das cidades continua fora da API');

-- A marca as próprias cidades
select lives_ok(
  $$ insert into public.marked_cities (city_id, visited_year) values ('99999999-0000-4000-8000-000000000002', 2019) $$,
  'A marca uma cidade do exterior, com o ano'
);
select lives_ok(
  $$ insert into public.marked_cities (city_id) values ('99999999-0000-4000-8000-000000000005') $$,
  'o ano é opcional'
);
select results_eq(
  $$ select city_id, name, state, country_code, country_name, is_territory, latitude::numeric, longitude::numeric, visited_year::int
     from public.my_marked_cities() $$,
  $$ values
    ('99999999-0000-4000-8000-000000000005'::uuid, 'Porto Zzilha', null, 'ZY', 'Ilha de Teste', true, 12.5, -70::numeric, null::int),
    ('99999999-0000-4000-8000-000000000002'::uuid, 'Zzlondres', null, 'ZZ', 'Terra de Teste', false, 51.5, -0.1, 2019) $$,
  'A vê as próprias cidades, com o ponto, o país e o ano'
);
select throws_ok(
  $$ insert into public.marked_cities (city_id) values ('99999999-0000-4000-8000-000000000002') $$,
  '23505', null,
  'a mesma cidade não entra duas vezes'
);
select throws_ok(
  $$ insert into public.marked_cities (user_id, city_id) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '99999999-0000-4000-8000-000000000003') $$,
  '42501', null,
  'A não escolhe de quem é a marcação: user_id não pode ser enviado'
);
select throws_ok(
  $$ insert into public.marked_cities (city_id) values ('99999999-0000-4000-8000-0000000000ff') $$,
  '23503', null,
  'cidade que não existe não entra'
);
select throws_ok(
  $$ insert into public.marked_cities (city_id, visited_year) values ('99999999-0000-4000-8000-000000000003', 1200) $$,
  '23514', null,
  'ano absurdo é recusado'
);
select lives_ok(
  $$ update public.marked_cities set visited_year = 2020 where city_id = '99999999-0000-4000-8000-000000000002' $$,
  'A muda o ano'
);
select throws_ok(
  $$ update public.marked_cities set city_id = '99999999-0000-4000-8000-000000000003' $$,
  '42501', null,
  'A não troca a cidade de uma marcação: desmarca e marca outra'
);
select throws_ok($$ select user_id from public.marked_cities $$, '42501', null, 'o dono da marcação não sai pela API');
select throws_ok($$ select created_at from public.marked_cities $$, '42501', null, 'a hora em que marcou não sai pela API');

-- B não vê nem mexe no que é de A
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';

select is_empty($$ select city_id from public.marked_cities $$, 'B não vê as marcações de A');
select is_empty($$ select city_id from public.my_marked_cities() $$, 'nem pela função do mapa');
select lives_ok(
  $$ insert into public.marked_cities (city_id, visited_year) values ('99999999-0000-4000-8000-000000000002', 2001) $$,
  'B marca a mesma cidade que A, sem conflito'
);
select lives_ok(
  $$ update public.marked_cities set visited_year = 1999 $$,
  'B tenta mudar o ano de todo mundo'
);
select lives_ok(
  $$ delete from public.marked_cities where city_id = '99999999-0000-4000-8000-000000000005' $$,
  'B tenta desmarcar uma cidade de A'
);
select results_eq(
  $$ select city_id, visited_year::int from public.marked_cities $$,
  $$ values ('99999999-0000-4000-8000-000000000002'::uuid, 1999) $$,
  'só a marcação de B mudou'
);

set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select results_eq(
  $$ select name, visited_year::int from public.my_marked_cities() $$,
  $$ values ('Porto Zzilha', null::int), ('Zzlondres', 2020) $$,
  'as marcações de A continuam iguais'
);

-- Visitante sem login
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select throws_ok($$ select city_id from public.marked_cities $$, '42501', null, 'visitante não lê as marcações');
select throws_ok(
  $$ insert into public.marked_cities (city_id) values ('99999999-0000-4000-8000-000000000002') $$,
  '42501', null,
  'visitante não marca cidade'
);
select throws_ok($$ select city_id from public.my_marked_cities() $$, '42501', null, 'visitante não chama a função do mapa');
select throws_ok($$ select id from public.search_world_cities('zzlondres') $$, '42501', null, 'visitante não usa a busca');
select throws_ok($$ select location from public.cities $$, '42501', null, 'visitante não baixa os pontos das cidades');

-- Conta logada, mas sem perfil: ainda não terminou o cadastro
reset role;
insert into auth.users (id, email) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c@example.com');
set local role authenticated;
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select throws_ok(
  $$ insert into public.marked_cities (city_id) values ('99999999-0000-4000-8000-000000000002') $$,
  '23503', null,
  'quem não terminou o cadastro não marca cidade'
);

-- Desmarcar e excluir a conta
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select lives_ok(
  $$ delete from public.marked_cities where city_id = '99999999-0000-4000-8000-000000000005' $$,
  'A desmarca uma cidade'
);
select results_eq(
  $$ select name from public.my_marked_cities() $$,
  $$ values ('Zzlondres') $$,
  'a outra continua marcada'
);

reset role;
delete from auth.users where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is(
  (select count(*)::int from public.marked_cities where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  0,
  'excluir a conta apaga as marcações'
);
select is(
  (select count(*)::int from public.marked_cities where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  1,
  'e não mexe nas de B'
);

select * from finish();
rollback;

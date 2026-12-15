-- Busca (D1): no empate do texto, sem distância, vence quem tem mais pessoas com visita pública.
begin;
-- Na nuvem o pgTAP não vem instalado. Instalado aqui, dentro da transação, ele some no rollback do fim.
create extension if not exists pgtap with schema extensions;
select plan(7);

-- O teste não depende da base: tudo volta no rollback do fim.
delete from public.visits;
delete from public.trips;
delete from public.places;

-- A, B e C registram; D busca. D segue C.
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c@example.com'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'd@example.com');

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))');

insert into public.cities (id, name, state, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Teste', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-city');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at)
select id, '99999999-0000-4000-8000-000000000001', now() from auth.users where email in ('a@example.com', 'b@example.com', 'c@example.com', 'd@example.com');

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Pessoa C', 'teste_c'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Pessoa D', 'teste_d');

insert into public.follows (follower_id, followee_id, status) values
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'active');

insert into public.consents (user_id, purpose, policy_version, granted) values
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'precise_location', 'teste-1', true);

-- Mesmo texto para "pastelaria"; a Alfa tem mais confiança.
insert into public.places (id, name, location, city_id, is_visitable, confidence, gers_id) values
  ('88888888-0000-4000-8000-00000000000a', 'Pastelaria Alfa', 'SRID=4326;POINT(0.2 0.2)', '99999999-0000-4000-8000-000000000001', true, 0.9, 'test-alfa'),
  ('88888888-0000-4000-8000-00000000000b', 'Pastelaria Beta', 'SRID=4326;POINT(0.8 0.8)', '99999999-0000-4000-8000-000000000001', true, 0.5, 'test-beta');

set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';
select results_eq(
  $$ select name from public.search_places('pastelaria') $$,
  $$ values ('Pastelaria Alfa'), ('Pastelaria Beta') $$,
  'sem visitas, a confiança desempata'
);

-- Na Beta: A registra pública (ainda não apareceu), B "só eu", C "seguidores" (D segue C).
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select public.create_visit('88888888-0000-4000-8000-00000000000b', current_date, 4, '{}', 'public');
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select public.create_visit('88888888-0000-4000-8000-00000000000b', current_date, 4, '{}', 'private');
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select public.create_visit('88888888-0000-4000-8000-00000000000b', current_date, 4, '{}', 'followers');

reset role;
-- As de B e C já apareceram; a de A ainda não.
update public.visits set publish_at = now() - interval '1 minute'
where user_id in ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc');

set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';
select results_eq(
  $$ select name from public.search_places('pastelaria') $$,
  $$ values ('Pastelaria Alfa'), ('Pastelaria Beta') $$,
  'visita que ainda não apareceu, "só eu" e "seguidores" não mexem na ordem'
);

reset role;
update public.visits set publish_at = now() - interval '1 minute'
where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';
select results_eq(
  $$ select name from public.search_places('pastelaria') $$,
  $$ values ('Pastelaria Beta'), ('Pastelaria Alfa') $$,
  'quando a visita pública aparece, ela passa na frente da confiança'
);

-- Agora a Beta tem 2 pessoas (A e B), com 2 visitas; a Alfa tem 1 pessoa (C), com 3 visitas.
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select public.create_visit('88888888-0000-4000-8000-00000000000b', current_date - 1, 4, '{}', 'public');
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select public.create_visit('88888888-0000-4000-8000-00000000000a', current_date - 1, 4, '{}', 'public');
select public.create_visit('88888888-0000-4000-8000-00000000000a', current_date - 2, 4, '{}', 'public');
select public.create_visit('88888888-0000-4000-8000-00000000000a', current_date - 3, 4, '{}', 'public');

reset role;
update public.visits set publish_at = now() - interval '1 minute';

set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';
select results_eq(
  $$ select name from public.search_places('pastelaria') $$,
  $$ values ('Pastelaria Beta'), ('Pastelaria Alfa') $$,
  'conta pessoas, não visitas: 3 visitas da mesma pessoa contam 1'
);

-- D1: a distância vem antes das visitas. D está em cima da Alfa e consentiu a localização.
select results_eq(
  $$ select name from public.search_places('pastelaria', 0.2, 0.2) $$,
  $$ values ('Pastelaria Alfa'), ('Pastelaria Beta') $$,
  'com a posição, a distância vem antes das visitas'
);

-- E o texto vem antes de tudo.
select is(
  (select name from public.search_places('pastelaria alfa') limit 1),
  'Pastelaria Alfa',
  'o nome exato continua em primeiro'
);

reset role;

select is_empty(
  $$ select 1 from information_schema.routines where routine_schema = 'public' and routine_name = 'search_places' and security_type = 'DEFINER' $$,
  'a busca continua com as permissões de quem busca'
);

select * from finish();
rollback;

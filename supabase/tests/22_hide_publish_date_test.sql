-- A data de publicação não sai pela API (achado da revisão de privacidade da Fatia 4): ela revelaria
-- a cidade onde a pessoa mora e as viagens dela. A dona recebe a data só das próprias visitas.
begin;
-- Na nuvem o pgTAP não vem instalado. Instalado aqui, dentro da transação, ele some no rollback do fim.
create extension if not exists pgtap with schema extensions;
select plan(11);

-- O teste não depende da base: tudo volta no rollback do fim.
delete from public.visits;
delete from public.trips;

-- A registra em casa; B vê as visitas públicas de A.
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com');

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))');

insert into public.cities (id, name, state, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Teste', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-city');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at)
select id, '99999999-0000-4000-8000-000000000001', now() from auth.users where email in ('a@example.com', 'b@example.com');

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b');

insert into public.places (id, name, location, city_id, is_visitable, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', true, 'test-snack');

create temporary table fx (label text primary key, id uuid, publish_on date);
grant select, insert on fx to authenticated, anon;

-- A registra em casa: o registro rápido ainda devolve a data a ela.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

insert into fx select 'a_casa', id, publish_on
from public.create_visit('88888888-0000-4000-8000-000000000001', current_date, 4, '{}', 'public');

select is(
  (select publish_on from fx where label = 'a_casa'),
  (timezone('America/Sao_Paulo', now() + interval '1 day'))::date,
  'o registro rápido devolve à dona a data em que a visita aparece'
);

select is(
  public.my_visit_publish_on((select id from fx where label = 'a_casa')),
  (timezone('America/Sao_Paulo', now() + interval '1 day'))::date,
  'a dona lê a data de publicação da própria visita pela função'
);

select throws_ok(
  $$ select publish_on from public.visits $$,
  '42501', null,
  'nem a dona lê publish_on direto pela API'
);

-- "Publicar agora" devolve a data de hoje.
select is(
  public.publish_visit_now((select id from fx where label = 'a_casa')),
  (timezone('America/Sao_Paulo', now()))::date,
  '"Publicar agora" devolve a nova data à dona'
);

-- B vê a visita de A, mas não a data em que ela apareceu.
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';

select results_eq(
  $$ select visited_on from public.visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  $$ values (current_date) $$,
  'B continua vendo a visita pública de A, com a data da visita'
);

select throws_ok(
  $$ select publish_on from public.visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  '42501', null,
  'B não lê a data de publicação da visita de A'
);

select throws_ok(
  $$ select id from public.visits order by publish_on $$,
  '42501', null,
  'B não ordena pela data de publicação para deduzi-la'
);

select is(
  public.my_visit_publish_on((select id from fx where label = 'a_casa')),
  null,
  'pela função, B não recebe a data da visita de A'
);

select is(
  public.publish_visit_now((select id from fx where label = 'a_casa')),
  null,
  '"Publicar agora" na visita de A não devolve nada a B'
);

-- Visitante sem login não chama a função.
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select throws_ok(
  $$ select public.my_visit_publish_on('00000000-0000-4000-8000-000000000000') $$,
  '42501', null,
  'visitante sem login não chama a função'
);

reset role;

select is(
  (select proconfig from pg_catalog.pg_proc where proname = 'my_visit_publish_on'),
  array['search_path=""'],
  'a função roda com o search_path vazio'
);

select * from finish();
rollback;

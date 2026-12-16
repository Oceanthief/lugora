-- "Quero ir" (seção 7.14, Fatia 4.3): a lista é privada. Só a dona vê, põe e tira lugares; o link
-- "onde eu vi" só aceita https.
begin;
select plan(25);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com');

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))');

insert into public.cities (id, name, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Casa', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-home-city');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000001', now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '99999999-0000-4000-8000-000000000001', now());

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b');

insert into public.places (id, name, location, city_id, is_visitable, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', true, 'test-snack'),
  ('88888888-0000-4000-8000-000000000002', 'Praça de Teste', 'SRID=4326;POINT(0.4 0.4)', '99999999-0000-4000-8000-000000000001', true, 'test-plaza');

-- Um lugar pendente (Fatia 5): a busca não o mostra, e a lista também não pode aceitá-lo.
insert into public.places (id, name, location, city_id, is_visitable, status, gers_id) values
  ('88888888-0000-4000-8000-000000000003', 'Bar Pendente de Teste', 'SRID=4326;POINT(0.3 0.3)', '99999999-0000-4000-8000-000000000001', true, 'pending', 'test-pending');

create temporary table fx (label text primary key, id uuid);
grant select, insert on fx to authenticated;

-- A cria a própria lista e salva um lugar
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

with nova as (insert into public.lists (kind) values ('want_to_go') returning id)
insert into fx select 'lista_a', id from nova;

select is(
  (select count(*)::int from public.lists),
  1,
  'A cria a própria lista "Quero ir"'
);
select throws_ok(
  $$ insert into public.lists (kind) values ('want_to_go') $$,
  '23505', null,
  'A não cria um segundo "Quero ir"'
);
select throws_ok(
  $$ insert into public.lists (kind) values ('curated') $$,
  '23514', null,
  'lista de curadoria ainda não existe (Fase 2)'
);
select throws_ok(
  $$ insert into public.lists (user_id, kind) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'want_to_go') $$,
  '42501', null,
  'A não escolhe de quem é a lista: user_id não pode ser enviado'
);

with novo as (
  insert into public.list_items (list_id, place_id, source_url)
  values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000001', 'https://www.instagram.com/p/abc123/')
  returning id
)
insert into fx select 'item_a', id from novo;

select results_eq(
  $$ select place_id, source_url from public.list_items $$,
  $$ values ('88888888-0000-4000-8000-000000000001'::uuid, 'https://www.instagram.com/p/abc123/') $$,
  'A vê o lugar salvo, com o link de onde viu'
);
select lives_ok(
  $$ insert into public.list_items (list_id, place_id) values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000002') $$,
  'o link é opcional'
);
select throws_ok(
  $$ insert into public.list_items (list_id, place_id) values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000001') $$,
  '23505', null,
  'o mesmo lugar não entra duas vezes na lista'
);
select throws_ok(
  $$ insert into public.list_items (list_id, place_id) values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000003') $$,
  '42501', null,
  'lugar pendente, que a busca não mostra, não entra na lista'
);

-- O link "onde eu vi": só https, sem espaço e com tamanho limitado
delete from public.list_items where place_id = '88888888-0000-4000-8000-000000000002';
select throws_ok(
  $$ insert into public.list_items (list_id, place_id, source_url) values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000002', 'javascript:alert(1)') $$,
  '23514', null,
  'link "javascript:" é recusado'
);
select throws_ok(
  $$ insert into public.list_items (list_id, place_id, source_url) values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000002', 'http://www.instagram.com/p/abc123/') $$,
  '23514', null,
  'link sem https é recusado'
);
select throws_ok(
  $$ insert into public.list_items (list_id, place_id, source_url) values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000002', 'https://www.instagram.com/p/abc 123/') $$,
  '23514', null,
  'link com espaço é recusado'
);
select throws_ok(
  $$ insert into public.list_items (list_id, place_id, source_url) values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000002', 'https://www.instagram.com/' || repeat('a', 2030)) $$,
  '23514', null,
  'link com mais de 2048 caracteres é recusado'
);
select throws_ok(
  $$ update public.list_items set source_url = 'https://www.tiktok.com/@alguem/video/1' where id = (select id from fx where label = 'item_a') $$,
  '42501', null,
  'nem a dona edita um item: para trocar o link, tira e salva de novo'
);

-- B não vê nada da lista de A, nem pela API
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';

select is((select count(*)::int from public.lists), 0, 'B não vê a lista de A');
select is((select count(*)::int from public.list_items), 0, 'B não vê os lugares da lista de A');
select throws_ok(
  $$ insert into public.list_items (list_id, place_id) values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000002') $$,
  '42501', null,
  'B não põe lugares na lista de A'
);

delete from public.list_items where id = (select id from fx where label = 'item_a');

with nova as (insert into public.lists (kind) values ('want_to_go') returning id)
insert into fx select 'lista_b', id from nova;
select is(
  (select count(*)::int from public.lists),
  1,
  'B cria a própria lista e vê só ela'
);

-- Sem login, nada
reset role;
set local role anon;
select throws_ok($$ select id from public.lists $$, '42501', null, 'sem login, não dá para ler listas');
select throws_ok($$ select id from public.list_items $$, '42501', null, 'sem login, não dá para ler itens');
select throws_ok(
  $$ insert into public.lists (kind) values ('want_to_go') $$,
  '42501', null,
  'sem login, não dá para criar lista'
);

-- De volta a A: o item continua lá, porque B tentou tirá-lo e não conseguiu
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

select is(
  (select count(*)::int from public.list_items where id = (select id from fx where label = 'item_a')),
  1,
  'B não tira lugares da lista de A'
);

delete from public.list_items where id = (select id from fx where label = 'item_a');
select is((select count(*)::int from public.list_items), 0, 'A tira o lugar da própria lista');

select throws_ok(
  $$ delete from public.lists where id = (select id from fx where label = 'lista_a') $$,
  '42501', null,
  'a lista em si não é apagada pela API'
);

-- Excluir a conta apaga a lista e os itens
reset role;
insert into public.list_items (list_id, place_id) values ((select id from fx where label = 'lista_a'), '88888888-0000-4000-8000-000000000001');
delete from auth.users where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select is(
  (select count(*)::int from public.lists where id = (select id from fx where label = 'lista_a')),
  0,
  'excluir a conta apaga a lista'
);
select is(
  (select count(*)::int from public.list_items where list_id = (select id from fx where label = 'lista_a')),
  0,
  'e os lugares dela'
);

select * from finish();
rollback;

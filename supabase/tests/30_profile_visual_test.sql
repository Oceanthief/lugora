-- O visual do perfil (Fatia 8, Entrega 3): a bio, os favoritos, as fotos para quem pode ver a visita
-- e o selo "1º a registrar" (seção 7.2; teste de aceitação 9 da seção 9.5).
begin;
select plan(35);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),   -- a dona do perfil
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com'),   -- desconhecida
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c@example.com'),   -- segue A
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'e@example.com');   -- entrou, mas não concluiu o cadastro

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 4,4 4,4 0,0 0)))');

insert into public.cities (id, name, state, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Casa', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-home-city');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000001', now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '99999999-0000-4000-8000-000000000001', now()),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '99999999-0000-4000-8000-000000000001', now());

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Pessoa C', 'teste_c');

insert into public.follows (follower_id, followee_id, status) values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'active');

insert into public.places (id, name, location, city_id, category, is_visitable, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.25 0.75)', '99999999-0000-4000-8000-000000000001', 'casual_eatery', true, 'test-snack'),
  ('88888888-0000-4000-8000-000000000002', 'Café de Teste', 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', 'cafe', true, 'test-cafe'),
  ('88888888-0000-4000-8000-000000000003', 'Praça de Teste', 'SRID=4326;POINT(0.75 0.25)', '99999999-0000-4000-8000-000000000001', 'plaza', true, 'test-plaza'),
  ('88888888-0000-4000-8000-000000000004', 'Museu de Teste', 'SRID=4326;POINT(0.75 0.75)', '99999999-0000-4000-8000-000000000001', 'museum', true, 'test-museum');

-- v1: A foi a primeira a registrar a Lanchonete; v2: B veio depois; v5: A voltou lá.
-- v3: A no Café, "só eu"; v4: A na Praça, "seguidores". Ninguém visitou o Museu.
insert into public.visits (id, user_id, place_id, visited_on, rating, visibility) values
  ('77777777-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 10, 4, 'public'),
  ('77777777-0000-4000-8000-000000000002', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000001', current_date - 9, 5, 'public'),
  ('77777777-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000002', current_date - 8, 3, 'private'),
  ('77777777-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000003', current_date - 7, 5, 'followers'),
  ('77777777-0000-4000-8000-000000000005', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 1, 4.5, 'public');

-- Fora da API: a ordem do registro e a publicação ficam fixas, para o teste não depender do relógio.
update public.visits set created_at = now() - interval '10 days', publish_at = now() - interval '9 days' where id = '77777777-0000-4000-8000-000000000001';
update public.visits set created_at = now() - interval '9 days', publish_at = now() - interval '8 days' where id = '77777777-0000-4000-8000-000000000002';
update public.visits set created_at = now() - interval '8 days', publish_at = now() - interval '7 days' where id = '77777777-0000-4000-8000-000000000003';
update public.visits set created_at = now() - interval '7 days', publish_at = now() - interval '6 days' where id = '77777777-0000-4000-8000-000000000004';
update public.visits set created_at = now() - interval '1 day', publish_at = now() - interval '1 hour' where id = '77777777-0000-4000-8000-000000000005';

-- Uma foto na visita pública e outra na "só eu", com os arquivos no Storage.
insert into public.photos (id, visit_id, user_id, width, height) values
  ('66666666-0000-4000-8000-000000000001', '77777777-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1600, 1200),
  ('66666666-0000-4000-8000-000000000003', '77777777-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1200, 1600);

insert into storage.objects (bucket_id, name, owner_id)
select 'photos', photo.path, photo.user_id::text from public.photos as photo
union all
select 'photos', photo.thumbnail_path, photo.user_id::text from public.photos as photo;

select is(
  (select (value #>> '{}')::int from public.app_parameters where key = 'profile_max_favorites'),
  4,
  'quantos favoritos cabem é parâmetro do banco, começando em 4'
);
select is(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.favorite_places'::regclass),
  true,
  'favorite_places tem RLS ligado'
);

select throws_ok(
  $$ insert into public.profiles (id, name, username) values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Pessoa E', 'favoritos') $$,
  '23514', null,
  'o @ favoritos é endereço do perfil e fica reservado'
);

-- A, a dona
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

select lives_ok(
  $$ update public.profiles set bio = 'Gosto de café e de praça.' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  'A escreve a própria bio'
);
select throws_ok(
  format($$ update public.profiles set bio = %L where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$, repeat('x', 161)),
  '23514', null,
  'a bio tem no máximo 160 caracteres'
);
select throws_ok(
  $$ update public.profiles set bio = '   ' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  '23514', null,
  'uma bio só de espaços não vale; o app manda null para apagar'
);

select lives_ok(
  $$ select public.set_favorite_places(array['88888888-0000-4000-8000-000000000003', '88888888-0000-4000-8000-000000000001']::uuid[]) $$,
  'A escolhe dois favoritos, a Praça primeiro'
);
select results_eq(
  $$ select place_id, position from public.favorite_places order by position $$,
  $$ values ('88888888-0000-4000-8000-000000000003'::uuid, 1::smallint), ('88888888-0000-4000-8000-000000000001'::uuid, 2::smallint) $$,
  'os favoritos ficam na ordem escolhida'
);
select throws_ok(
  $$ select public.set_favorite_places(array['88888888-0000-4000-8000-000000000004']::uuid[]) $$,
  '42501', null,
  'lugar que A nunca visitou não vira favorito'
);
select throws_ok(
  $$ select public.set_favorite_places(array['88888888-0000-4000-8000-000000000001', '88888888-0000-4000-8000-000000000002', '88888888-0000-4000-8000-000000000003', '88888888-0000-4000-8000-000000000004', '88888888-0000-4000-8000-000000000001']::uuid[]) $$,
  '23514', null,
  'mais favoritos do que o parâmetro não entram'
);
select throws_ok(
  $$ select public.set_favorite_places(array['88888888-0000-4000-8000-000000000001', '88888888-0000-4000-8000-000000000001']::uuid[]) $$,
  '23505', null,
  'o mesmo lugar não entra duas vezes'
);
select is(
  (select count(*)::int from public.favorite_places),
  2,
  'uma troca que falha não apaga os favoritos de antes'
);
select is(
  (select count(*)::int from public.photos),
  2,
  'A vê as duas fotos'
);
select is(
  (select count(*)::int from storage.objects where bucket_id = 'photos'),
  4,
  'e os quatro arquivos'
);
select set_eq(
  $$ select visit_id from public.first_to_register_visits('teste_a') $$,
  $$ values ('77777777-0000-4000-8000-000000000001'::uuid), ('77777777-0000-4000-8000-000000000003'::uuid), ('77777777-0000-4000-8000-000000000004'::uuid) $$,
  'A vê o selo na primeira visita a cada lugar, inclusive nas que só ela vê; a volta à Lanchonete não ganha selo'
);
select set_eq(
  $$ select visit_id from public.my_published_visits() $$,
  $$ values ('77777777-0000-4000-8000-000000000001'::uuid), ('77777777-0000-4000-8000-000000000005'::uuid) $$,
  'A sabe quais das suas visitas uma desconhecida já vê: as públicas já publicadas'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'favorite_places')),
  2,
  'os favoritos vão no arquivo dos meus dados'
);
select is(
  (select public.export_my_data() #>> '{profile,bio}'),
  'Gosto de café e de praça.',
  'a bio também'
);

-- B, desconhecida
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';

select lives_ok(
  $$ update public.profiles set bio = 'invadi' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  'B tenta mudar a bio de A: o RLS só não acha a linha'
);
select is(
  (select bio from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'Gosto de café e de praça.',
  'e a bio de A continua a mesma'
);
select results_eq(
  $$ select place_id from public.favorite_places where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' order by position $$,
  $$ values ('88888888-0000-4000-8000-000000000001'::uuid) $$,
  'B vê só o favorito de A que vem de visita pública; a Praça, de visita "seguidores", não aparece'
);
select throws_ok(
  $$ insert into public.favorite_places (place_id, position) values ('88888888-0000-4000-8000-000000000003', 1) $$,
  '42501', null,
  'B não escolhe favorito em lugar que não visitou'
);
select lives_ok(
  $$ select public.set_favorite_places(array['88888888-0000-4000-8000-000000000001']::uuid[]) $$,
  'B escolhe o próprio favorito'
);
select is(
  (select count(*)::int from public.favorite_places where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  1,
  'e a troca de B não mexe nos favoritos de A'
);
select results_eq(
  $$ select id from public.photos $$,
  $$ values ('66666666-0000-4000-8000-000000000001'::uuid) $$,
  'B vê a foto da visita pública de A, e não a da visita "só eu"'
);
select set_eq(
  $$ select name from storage.objects where bucket_id = 'photos' $$,
  $$ select unnest(array[photo.path, photo.thumbnail_path]) from public.photos as photo where photo.id = '66666666-0000-4000-8000-000000000001' $$,
  'no Storage, B só alcança os arquivos dessa foto'
);
select lives_ok(
  $$ delete from public.photos where id = '66666666-0000-4000-8000-000000000001' $$,
  'B tenta tirar a foto de A: o RLS só não acha a linha'
);
select is(
  (select count(*)::int from public.photos),
  1,
  'e a foto continua lá'
);
select set_eq(
  $$ select visit_id from public.first_to_register_visits('teste_a') $$,
  $$ values ('77777777-0000-4000-8000-000000000001'::uuid) $$,
  'B vê o selo de A só na visita pública (teste de aceitação 9)'
);
select is_empty(
  $$ select visit_id from public.first_to_register_visits('teste_b') $$,
  'B chegou depois de A na Lanchonete: sem selo'
);

-- C, que segue A
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select set_eq(
  $$ select visit_id from public.first_to_register_visits('teste_a') $$,
  $$ values ('77777777-0000-4000-8000-000000000001'::uuid), ('77777777-0000-4000-8000-000000000004'::uuid) $$,
  'C vê também o selo da visita "seguidores"'
);

-- E entrou, mas não concluiu o cadastro
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';
select is_empty($$ select visit_id from public.first_to_register_visits('teste_a') $$, 'sem perfil completo, nenhum selo');
select is((select count(*)::int from public.photos), 0, 'nem foto');

-- Visitante sem login
set local role anon;
select throws_ok($$ select * from public.first_to_register_visits('teste_a') $$, '42501', null, 'sem login, nem o selo nem os favoritos');
select throws_ok($$ select * from public.my_published_visits() $$, '42501', null, 'nem a lista das próprias visitas públicas');

select * from finish();
rollback;

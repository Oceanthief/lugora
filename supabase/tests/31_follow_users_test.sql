-- Seguir e perfil privado (Fatia 9, Entrega 1; seções 7.13 e 9.3): seguir é em nome próprio, o
-- status é decidido pelo banco, perfil privado exige aprovação, e o pedido pendente não libera nada.
begin;
select plan(31);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),   -- quem é seguida
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com'),   -- segue A enquanto o perfil é público
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c@example.com'),   -- pede para seguir A com o perfil privado
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'd@example.com'),   -- pede e espera A abrir o perfil
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'e@example.com');   -- entrou, mas não concluiu o cadastro

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 4,4 4,4 0,0 0)))');
insert into public.cities (id, name, state, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Casa', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-home-city');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000001', now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '99999999-0000-4000-8000-000000000001', now()),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '99999999-0000-4000-8000-000000000001', now()),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '99999999-0000-4000-8000-000000000001', now());

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Pessoa C', 'teste_c'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Pessoa D', 'teste_d');

insert into public.places (id, name, location, city_id, category, is_visitable, is_sensitive, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.25 0.75)', '99999999-0000-4000-8000-000000000001', 'casual_eatery', true, false, 'test-snack');

-- Uma visita "seguidores" de A, já publicada: é o que o seguir libera (teste 3 da seção 9.5).
insert into public.visits (id, user_id, place_id, visited_on, rating, visibility) values
  ('77777777-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 3, 4, 'followers');
update public.visits set publish_at = now() - interval '1 day';

select is((select is_private from public.profiles where username = 'teste_a'), false, 'o perfil nasce público');
select throws_ok(
  $$ update public.profiles set username = 'seguindo' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  '23514', null, 'o @ "seguindo" fica reservado: é endereço do perfil'
);
select throws_ok(
  $$ update public.profiles set username = 'seguidores' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  '23514', null, 'o @ "seguidores" fica reservado: é endereço do perfil'
);

-- Sem login, nada
set local role anon;
select throws_ok($$ select * from public.follow_counts('teste_a') $$, '42501', null, 'sem login, os números de seguir nem podem ser pedidos');
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated"}';
select throws_ok(
  $$ insert into public.follows (followee_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
  '42501', null, 'uma sessão sem identidade não segue ninguém'
);

-- E entrou, mas não concluiu o cadastro
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';
select is_empty($$ select * from public.follow_counts('teste_a') $$, 'sem o cadastro concluído, os números de seguir não saem');
select throws_ok(
  $$ insert into public.follows (followee_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
  '42501', null, 'sem o cadastro concluído, não dá para seguir: o perfil de A nem aparece'
);

-- B segue A com o perfil público: entra aceito na hora
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select lives_ok(
  $$ insert into public.follows (followee_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
  'B segue A mandando só quem seguir'
);
select results_eq(
  $$ select follower_id, status from public.follows where followee_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  $$ values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'active') $$,
  'quem segue é quem está logado, e o perfil público aceita na hora'
);
select throws_ok(
  $$ insert into public.follows (follower_id, followee_id) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
  '42501', null, 'ninguém segue em nome de outra pessoa'
);
select throws_ok(
  $$ insert into public.follows (followee_id, status) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'active') $$,
  '42501', null, 'o status não vem da API'
);
select throws_ok(
  $$ insert into public.follows (followee_id) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') $$,
  '23514', null, 'ninguém segue a si mesma'
);
select is(
  (select count(*)::int from public.visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  1, 'teste 3: seguindo A, B vê a visita "seguidores"'
);
update public.profiles set is_private = true where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is((select is_private from public.profiles where username = 'teste_a'), false, 'B não fecha o perfil de A');

-- A fecha o perfil
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select lives_ok(
  $$ update public.profiles set is_private = true where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  'A torna o próprio perfil privado'
);
select is((select is_private from public.profiles where username = 'teste_a'), true, 'o perfil de A ficou privado');

-- C pede para seguir: fica pendente, e pendente não libera nada
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
insert into public.follows (followee_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
select is(
  (select status from public.follows where follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'pending', 'com o perfil privado, seguir vira um pedido'
);
select is(
  (select count(*)::int from public.visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  0, 'teste 3: o pedido pendente não libera a visita "seguidores"'
);
update public.follows set status = 'active' where follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
select is(
  (select status from public.follows where follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'pending', 'C não aceita o próprio pedido'
);
select is(
  (select count(*)::int from public.follows where followee_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  1, 'C só vê a própria relação com A, não a de B'
);

-- B, que já segue, não aceita pedidos alheios
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
update public.follows set status = 'active' where follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
select results_eq(
  $$ select followers, following from public.follow_counts('teste_a') $$,
  $$ values (1, 0) $$,
  'B não aceita o pedido de C, e os números só contam relações aceitas'
);

-- A aceita C
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
update public.follows set status = 'active'
  where follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' and followee_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is(
  (select status from public.follows where follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'active', 'A aceita o pedido de C'
);
update public.follows set status = 'pending' where follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
select is(
  (select status from public.follows where follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'active', 'uma relação aceita não volta a pendente'
);
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select is(
  (select count(*)::int from public.visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  1, 'teste 3: aceita, C vê a visita "seguidores"'
);

-- D pede; A abre o perfil, e o pedido é aceito sozinho
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';
insert into public.follows (followee_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
update public.profiles set is_private = false where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is(
  (select status from public.follows where follower_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'active', 'ao abrir o perfil, os pedidos que esperavam são aceitos'
);
select results_eq(
  $$ select followers, following from public.follow_counts('teste_a') $$,
  $$ values (3, 0) $$,
  'A tem três seguidoras'
);

-- Desfazer: quem segue deixa de seguir; quem é seguida tira uma seguidora; mais ninguém mexe
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
delete from public.follows where followee_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is(
  (select count(*)::int from public.follows where follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  0, 'C deixa de seguir A'
);
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
delete from public.follows where follower_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select results_eq(
  $$ select followers, following from public.follow_counts('teste_a') $$,
  $$ values (2, 0) $$,
  'C saiu sozinha; B não desfez a relação de D com A'
);
delete from public.follows where follower_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
select results_eq(
  $$ select followers, following from public.follow_counts('teste_a') $$,
  $$ values (1, 0) $$,
  'A tira D das suas seguidoras: sobrou só B'
);
select results_eq(
  $$ select followers, following from public.follow_counts('teste_b') $$,
  $$ values (0, 1) $$,
  'B segue uma pessoa'
);
select is_empty($$ select * from public.follow_counts('ninguem') $$, 'um @ que não existe não tem números');

select * from finish();
rollback;

-- Bloquear e denunciar (Fatia 9, Entrega 3; seção 7.13): o bloqueio é em mão dupla e some com a
-- pessoa em tudo (aceite da fatia: "A bloqueou B, então B não vê A em lugar nenhum"); a denúncia
-- tem motivo fixo, alvo visível e nunca conteúdo próprio.
begin;
select plan(41);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),   -- bloqueia B
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com'),   -- bloqueada por A
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c@example.com'),   -- segue A, sem bloqueio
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

-- B segue A e A segue B; C segue A.
insert into public.follows (follower_id, followee_id, status) values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'active'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'active'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'active');

insert into public.places (id, name, location, city_id, category, is_visitable, is_sensitive, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.25 0.75)', '99999999-0000-4000-8000-000000000001', 'casual_eatery', true, false, 'test-snack');

-- Uma visita pública de A, com foto e favorito, e uma pública de B.
insert into public.visits (id, user_id, place_id, visited_on, rating, visibility) values
  ('77777777-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 2, 4, 'public'),
  ('77777777-0000-4000-8000-000000000002', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000001', current_date - 1, 3, 'public');
update public.visits set publish_at = now() - interval '1 day';
insert into public.photos (id, visit_id, user_id, width, height, position) values
  ('66666666-0000-4000-8000-000000000001', '77777777-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1600, 1200, 1);
insert into public.favorite_places (user_id, place_id, position) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', 1);

select throws_ok(
  $$ insert into public.blocks (blocker_id, blocked_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
  '23514', null, 'ninguém bloqueia a si mesma'
);
select throws_ok(
  $$ insert into public.content_reports (reporter_id, target_type, target_id, reason) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'comment', '77777777-0000-4000-8000-000000000002', 'spam') $$,
  '23514', null, 'a denúncia só aceita perfil, visita ou foto'
);
select throws_ok(
  $$ insert into public.content_reports (reporter_id, target_type, target_id, reason) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'visit', '77777777-0000-4000-8000-000000000002', 'ugly') $$,
  '23514', null, 'a denúncia só aceita os motivos fixos'
);

-- Sem login, nada
set local role anon;
select throws_ok($$ select blocked_id from public.blocks $$, '42501', null, 'visitante não lê bloqueios');
select throws_ok($$ select * from public.my_blocked_people() $$, '42501', null, 'visitante não chama a lista de bloqueados');
select throws_ok($$ select target_type from public.content_reports $$, '42501', null, 'visitante não lê denúncias');

-- Antes do bloqueio: B vê A inteira
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is((select count(*)::int from public.profiles where username = 'teste_a'), 1, 'antes do bloqueio, B vê o perfil de A');
select is((select count(*)::int from public.feed_visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 1, 'antes do bloqueio, a visita de A está no feed de B');

-- B denuncia a visita e a foto de A
select lives_ok(
  $$ insert into public.content_reports (target_type, target_id, reason) values ('visit', '77777777-0000-4000-8000-000000000001', 'offensive') $$,
  'B denuncia uma visita de A que pode ver'
);
select lives_ok(
  $$ insert into public.content_reports (target_type, target_id, reason) values ('photo', '66666666-0000-4000-8000-000000000001', 'private_info') $$,
  'B denuncia a foto dessa visita'
);
select throws_ok(
  $$ insert into public.content_reports (target_type, target_id, reason) values ('visit', '77777777-0000-4000-8000-000000000001', 'spam') $$,
  '23505', null, 'uma denúncia por pessoa e alvo: a segunda é recusada'
);
select throws_ok(
  $$ insert into public.content_reports (target_type, target_id, reason) values ('visit', '77777777-0000-4000-8000-000000000002', 'spam') $$,
  '23514', null, 'ninguém denuncia a própria visita'
);
select throws_ok(
  $$ insert into public.content_reports (target_type, target_id, reason) values ('profile', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'spam') $$,
  '23514', null, 'ninguém denuncia o próprio perfil'
);
select throws_ok(
  $$ insert into public.content_reports (target_type, target_id, reason) values ('visit', '77777777-0000-4000-8000-000000000099', 'spam') $$,
  '42501', null, 'o alvo precisa existir'
);
select throws_ok(
  $$ insert into public.content_reports (reporter_id, target_type, target_id, reason) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'profile', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'spam') $$,
  '42501', null, 'ninguém denuncia em nome de outra pessoa'
);
select throws_ok($$ select status from public.content_reports $$, '42501', null, 'o andamento da denúncia não sai pela API');
select results_eq(
  $$ select target_type, reason from public.content_reports order by target_type $$,
  $$ values ('photo', 'private_info'), ('visit', 'offensive') $$,
  'B vê as próprias denúncias, com o alvo e o motivo'
);

-- A bloqueia B
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select is((select count(*)::int from public.content_reports), 0, 'A não vê as denúncias de B');
select throws_ok(
  $$ insert into public.blocks (blocker_id, blocked_id) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') $$,
  '42501', null, 'ninguém bloqueia em nome de outra pessoa'
);
select lives_ok(
  $$ insert into public.blocks (blocked_id) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') $$,
  'A bloqueia B mandando só quem bloquear'
);
select is((select count(*)::int from public.follows), 1, 'o bloqueio desfez o seguir nas duas direções; sobrou C seguindo A');
select results_eq(
  $$ select user_id, name, username from public.my_blocked_people() $$,
  $$ values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'Pessoa B', 'teste_b') $$,
  'A vê quem bloqueou, com nome e @, para poder desbloquear'
);
select is((select count(*)::int from public.profiles where username = 'teste_b'), 0, 'mão dupla: A também deixa de ver o perfil de B');
select is((select count(*)::int from public.visits where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'), 0, 'mão dupla: A deixa de ver as visitas de B');
select is(
  (select jsonb_array_length(public.export_my_data() -> 'blocked')),
  1, 'a exportação leva os bloqueios'
);
select is(
  (select public.export_my_data() -> 'blocked' -> 0 ->> 'username'),
  'teste_b', 'a exportação diz quem foi bloqueado'
);

-- B, bloqueada: A sumiu em tudo (aceite da fatia)
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is((select count(*)::int from public.profiles where username = 'teste_a'), 0, 'B não vê o perfil de A');
select is((select count(*)::int from public.visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 0, 'B não vê as visitas de A');
select is((select count(*)::int from public.photos where visit_id = '77777777-0000-4000-8000-000000000001'), 0, 'B não vê as fotos de A');
select is((select count(*)::int from public.favorite_places where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 0, 'B não vê os favoritos de A');
select is_empty($$ select * from public.profile_summary('teste_a') $$, 'B não recebe os números de A');
select is_empty($$ select * from public.profile_map('teste_a') $$, 'B não recebe o mapa de A');
select is_empty($$ select * from public.first_to_register_visits('teste_a') $$, 'B não recebe os selos de A');
select is_empty($$ select * from public.follow_counts('teste_a') $$, 'B não recebe os números de seguir de A');
select is_empty($$ select * from public.feed_visits $$, 'o feed de B ficou sem A');
select throws_ok(
  $$ insert into public.follows (followee_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
  '42501', null, 'B não consegue seguir A de novo'
);
select is((select count(*)::int from public.blocks), 0, 'B não fica sabendo do bloqueio');
select is(
  (select jsonb_array_length(public.export_my_data() -> 'reports')),
  2, 'a exportação de B leva as denúncias que ela fez'
);

-- C, sem bloqueio, segue vendo A
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select is((select count(*)::int from public.feed_visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 1, 'o bloqueio de B não muda nada para C');

-- A desbloqueia: B volta a ver A, mas o seguir não volta sozinho
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
delete from public.blocks where blocked_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is((select count(*)::int from public.profiles where username = 'teste_a'), 1, 'desbloqueada, B volta a ver o perfil de A');
select is((select count(*)::int from public.follows), 0, 'o seguir desfeito pelo bloqueio não volta sozinho');

select * from finish();
rollback;

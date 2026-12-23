-- Eventos de produto (Fatia 10, Entrega 1; seção 12): o banco grava cada fato de uso, ninguém lê
-- pela API, e a ligação com a pessoa só existe com o consentimento de análises (seção 9.1).
begin;
select plan(32);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),   -- aceitou análises
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com'),   -- não aceitou
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'e@example.com');   -- entrou, mas não concluiu o cadastro

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 4,4 4,4 0,0 0)))');
insert into public.cities (id, name, state, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Casa', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-home-city');
insert into public.profiles_private (user_id, home_city_id, age_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000001', now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '99999999-0000-4000-8000-000000000001', now());
insert into public.consents (user_id, purpose, policy_version, granted) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'essential', 'teste', true),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'analytics', 'teste', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'essential', 'teste', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'analytics', 'teste', false);

-- A carga de exemplo (seed) também gera eventos; aqui só interessam os deste teste.
delete from public.events;

-- O cadastro (a linha do perfil) é o primeiro evento.
insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b');
insert into public.places (id, name, location, city_id, category, is_visitable, is_sensitive, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.25 0.75)', '99999999-0000-4000-8000-000000000001', 'casual_eatery', true, false, 'test-snack');

select is((select count(*)::int from public.events where name = 'signup_completed' and user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 1, 'o cadastro de A virou evento ligado a A');
select is((select count(*)::int from public.events where name = 'signup_completed' and user_id is null), 1, 'o cadastro de B virou evento sem pessoa: B não aceitou análises');
select is((select count(*)::int from public.events where name = 'place_created'), 0, 'lugar da base não é evento de ninguém');

-- Visitante
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select count(*) from public.events $$, '42501', null, 'visitante não lê eventos');
select throws_ok($$ insert into public.events (name) values ('map_viewed') $$, '42501', null, 'visitante não grava eventos');
select throws_ok($$ select public.track_event('map_viewed') $$, '42501', null, 'visitante não registra evento de tela');
reset role;

-- Quem entrou sem concluir o cadastro
set local role authenticated;
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';
select throws_ok($$ select public.track_event('map_viewed') $$, '42501', null, 'sem perfil, não há evento de tela');
reset role;

-- A, logada: a API não lê nem grava direto; a tela só registra os três eventos de tela.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select throws_ok($$ select count(*) from public.events $$, '42501', null, 'ninguém lê eventos pela API, nem os próprios');
select throws_ok($$ insert into public.events (user_id, name) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'visit_created') $$, '42501', null, 'ninguém grava evento direto pela API');
select throws_ok($$ select public.track_event('visit_created') $$, '23514', null, 'a tela não inventa evento do banco');
select throws_ok($$ select public.track_event('qualquer') $$, '23514', null, 'nome desconhecido é recusado');
select lives_ok($$ select public.track_event('map_viewed') $$, 'A abriu o mapa');

-- A registra uma visita, marca uma cidade, guarda um Quero ir, segue B e avisa que um lugar fechou.
-- Três visitas: avisar sobre um lugar exige pelo menos 3 (place_flag_min_visits).
insert into public.visits (place_id, visited_on, rating, visibility) values
  ('88888888-0000-4000-8000-000000000001', current_date, 4, 'public'),
  ('88888888-0000-4000-8000-000000000001', current_date - 1, 4, 'public'),
  ('88888888-0000-4000-8000-000000000001', current_date - 2, 3, 'public');
insert into public.marked_cities (city_id, visited_year) values ('99999999-0000-4000-8000-000000000001', 2020);
insert into public.lists (kind) values ('want_to_go');   -- em dois passos: a política do item só vê a lista já gravada
insert into public.list_items (list_id, place_id)
  values ((select list.id from public.lists as list where list.user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), '88888888-0000-4000-8000-000000000001');
insert into public.follows (followee_id) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
select public.flag_place('88888888-0000-4000-8000-000000000001', 'closed_permanently');
select public.flag_place('88888888-0000-4000-8000-000000000001', 'wrong_category', 'bakery');
reset role;

select results_eq(
  $$ select name, count(*)::int from public.events where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' group by name order by name $$,
  $$ values ('category_corrected', 1), ('city_marked', 1), ('map_viewed', 1), ('place_flagged', 1), ('signup_completed', 1), ('user_followed', 1), ('visit_created', 3), ('want_to_go_added', 1) $$,
  'cada ação de A virou um evento ligado a A'
);
select is(
  (select distinct properties from public.events where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and name = 'visit_created'),
  '{"visibility": "public", "is_resident": true}'::jsonb,
  'a visita guarda só a visibilidade e se é de moradora'
);
select is(
  (select properties ->> 'kind' from public.events where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and name = 'place_flagged'),
  'closed_permanently', 'o aviso guarda o tipo'
);

-- Fotos: a primeira completa a visita; a segunda, não.
insert into public.photos (id, visit_id, user_id, width, height, position) values
  ('66666666-0000-4000-8000-000000000001', (select visit.id from public.visits as visit where visit.user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and visit.visited_on = current_date), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1600, 1200, 1);
select is((select count(*)::int from public.events where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and name = 'visit_completed'), 1, 'a primeira foto completa a visita');
insert into public.photos (id, visit_id, user_id, width, height, position) values
  ('66666666-0000-4000-8000-000000000002', (select visit.id from public.visits as visit where visit.user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and visit.visited_on = current_date), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1600, 1200, 2);
select is((select count(*)::int from public.events where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and name = 'photo_added'), 2, 'cada foto é um evento');
select is((select count(*)::int from public.events where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and name = 'visit_completed'), 1, 'a segunda foto não completa de novo');

-- B, sem o consentimento: os eventos existem, mas sem pessoa.
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
insert into public.visits (place_id, visited_on, rating, visibility) values ('88888888-0000-4000-8000-000000000001', current_date, 3, 'private');
select lives_ok($$ select public.track_event('map_viewed') $$, 'B abriu o mapa');
reset role;
select is((select count(*)::int from public.events where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'), 0, 'nada fica ligado a B');
select is((select count(*)::int from public.events where user_id is null and name = 'visit_created'), 1, 'a visita de B conta no volume, sem pessoa');
select is((select count(*)::int from public.events where name = 'map_viewed'), 2, 'os dois mapas abertos contam');

-- Denúncia: só a de foto é evento. B denuncia a foto e a visita de A.
update public.visits set publish_at = now() - interval '1 day' where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';   -- B só denuncia o que vê
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
insert into public.content_reports (target_type, target_id, reason) values ('photo', '66666666-0000-4000-8000-000000000001', 'offensive');
insert into public.content_reports (target_type, target_id, reason) values ('visit', (select visit.id from public.visits as visit where visit.user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and visit.visited_on = current_date), 'spam');
reset role;
select is((select count(*)::int from public.events where name = 'photo_reported'), 1, 'a denúncia de foto é evento; a de visita, não');

-- Lugar criado por A, depois verificado e depois mesclado: os dois últimos são do sistema.
insert into public.places (id, name, location, city_id, category, is_visitable, is_sensitive, origin, status, created_by) values
  ('88888888-0000-4000-8000-000000000002', 'Bar Novo', 'SRID=4326;POINT(0.30 0.70)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'user', 'pending', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
select is((select count(*)::int from public.events where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and name = 'place_created'), 1, 'o lugar criado por A é evento de A');
update public.places set status = 'active' where id = '88888888-0000-4000-8000-000000000002';
select is((select user_id is null from public.events where name = 'place_verified'), true, 'a verificação é evento do sistema, sem pessoa');
update public.places set status = 'merged' where id = '88888888-0000-4000-8000-000000000002';
select is((select count(*)::int from public.events where name = 'place_merged' and user_id is null), 1, 'a mescla é evento do sistema');
update public.places set status = 'closed' where id = '88888888-0000-4000-8000-000000000002';
select is((select count(*)::int from public.events where name in ('place_verified', 'place_merged')), 2, 'fechar não é evento');

-- Exportar: A leva os próprios eventos; B, nenhum.
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select is(
  (select jsonb_array_length(public.export_my_data() -> 'events')),
  (select count(*)::int from public.events where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'a exportação de A traz todos os eventos ligados a A'
);
select is(
  (select public.export_my_data() -> 'events' -> 0 ->> 'name'),
  'signup_completed', 'o primeiro evento exportado é o cadastro'
);
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is((select jsonb_array_length(public.export_my_data() -> 'events')), 0, 'a exportação de B não tem eventos: nada está ligado a B');

-- O agregado semanal, só para quem tem o banco.
select results_eq(
  $$ select signups, active_users, visits, photos, places_created, follows from private.weekly_metrics where week_start = date_trunc('week', now())::date $$,
  $$ values (2::bigint, 1::bigint, 4::bigint, 2::bigint, 1::bigint, 1::bigint) $$,
  'a semana tem 2 cadastros, 1 pessoa ativa (B não conta), 4 visitas, 2 fotos, 1 lugar e 1 seguir'
);

-- Excluir a conta leva os eventos ligados a ela.
delete from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is((select count(*)::int from public.events where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 0, 'os eventos de A somem com o perfil');

select * from finish();
rollback;

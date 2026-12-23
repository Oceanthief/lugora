-- O feed e o "Em alta" (Fatia 9, Entrega 2; seções 7.13 e 9.3): o feed herda a regra de visibilidade
-- das visitas e só traz quem a pessoa segue; o "Em alta" conta só visitas públicas já publicadas da
-- cidade de quem vê.
begin;
select plan(20);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),   -- quem vê: segue B
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com'),   -- seguida por A
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c@example.com'),   -- não é seguida; visita a cidade de A
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'd@example.com'),   -- pediu para seguir B, sem resposta
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'e@example.com');   -- entrou, mas não concluiu o cadastro

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 4,4 4,4 0,0 0)))');
insert into public.cities (id, name, state, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Casa', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-home-city'),
  ('99999999-0000-4000-8000-000000000002', 'Cidade Distante', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((2 2,2 3,3 3,3 2,2 2)))', 'test-far-city');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000001', now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '99999999-0000-4000-8000-000000000001', now()),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '99999999-0000-4000-8000-000000000002', now()),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '99999999-0000-4000-8000-000000000001', now());

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Pessoa C', 'teste_c'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Pessoa D', 'teste_d');

insert into public.follows (follower_id, followee_id, status) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'active'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'pending');

insert into public.places (id, name, location, city_id, category, is_visitable, is_sensitive, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.25 0.75)', '99999999-0000-4000-8000-000000000001', 'casual_eatery', true, false, 'test-snack'),
  ('88888888-0000-4000-8000-000000000002', 'Café de Teste', 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', 'cafe', true, false, 'test-cafe'),
  ('88888888-0000-4000-8000-000000000003', 'Praça de Teste', 'SRID=4326;POINT(0.75 0.25)', '99999999-0000-4000-8000-000000000001', 'plaza', true, false, 'test-plaza'),
  ('88888888-0000-4000-8000-000000000004', 'Bar Distante', 'SRID=4326;POINT(2.5 2.5)', '99999999-0000-4000-8000-000000000002', 'bar', true, false, 'test-far-bar');

-- As visitas. O gatilho calcula publish_at; aqui, fora da API, as datas são ajustadas para o teste.
insert into public.visits (id, user_id, place_id, visited_on, rating, visibility) values
  -- B: pública antiga, pública recente, "seguidores", "só eu", e uma ainda não publicada
  ('77777777-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000001', current_date - 40, 4, 'public'),
  ('77777777-0000-4000-8000-000000000002', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000001', current_date - 2, 4.5, 'public'),
  ('77777777-0000-4000-8000-000000000003', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000002', current_date - 5, 5, 'followers'),
  ('77777777-0000-4000-8000-000000000004', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000003', current_date - 1, 3, 'private'),
  ('77777777-0000-4000-8000-000000000005', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000003', current_date, 2, 'public'),
  -- C, que A não segue: pública recente na Lanchonete e no Café
  ('77777777-0000-4000-8000-000000000006', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '88888888-0000-4000-8000-000000000001', current_date - 3, 3.5, 'public'),
  ('77777777-0000-4000-8000-000000000007', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '88888888-0000-4000-8000-000000000002', current_date - 3, 4, 'public'),
  -- A: as próprias, que não entram no próprio feed; a do Café é "seguidores"
  ('77777777-0000-4000-8000-000000000008', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 1, 4, 'public'),
  ('77777777-0000-4000-8000-000000000009', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000002', current_date - 1, 4, 'followers'),
  -- D: pública recente na cidade distante
  ('77777777-0000-4000-8000-000000000010', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', '88888888-0000-4000-8000-000000000004', current_date - 1, 4, 'public');

update public.visits set publish_at = now() - interval '1 day' where id <> '77777777-0000-4000-8000-000000000005';
-- A quinta de B ainda não apareceu para os outros (seção 7.5).
update public.visits set publish_at = now() + interval '1 day' where id = '77777777-0000-4000-8000-000000000005';

-- Uma foto na visita pública recente de B na Lanchonete.
insert into public.photos (id, visit_id, user_id, width, height, position) values
  ('66666666-0000-4000-8000-000000000001', '77777777-0000-4000-8000-000000000002', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 1600, 1200, 1);

select is(
  (select count(*)::int from public.app_parameters where key in ('feed_page_size', 'trending_window_days', 'trending_min_people', 'trending_max_places')),
  4, 'o tamanho da página e a regra do "Em alta" são parâmetros do banco'
);
select ok(
  (select 'security_invoker=true' = any (reloptions) from pg_catalog.pg_class where relname = 'feed_visits' and relnamespace = 'public'::regnamespace),
  'a view do feed roda com as permissões de quem consulta (seção 9.4)'
);

-- Sem login, nada
set local role anon;
select throws_ok($$ select * from public.feed_visits $$, '42501', null, 'visitante não lê o feed');
select throws_ok($$ select * from public.trending_places() $$, '42501', null, 'visitante não vê o "Em alta"');

-- E entrou, mas não concluiu o cadastro
set local role authenticated;
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';
select is_empty($$ select * from public.feed_visits $$, 'sem o cadastro concluído, o feed é vazio');
select is_empty($$ select * from public.trending_places() $$, 'sem o cadastro concluído, o "Em alta" é vazio');

-- A segue B
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select results_eq(
  $$ select id from public.feed_visits order by visited_on desc, id $$,
  $$ values ('77777777-0000-4000-8000-000000000002'::uuid), ('77777777-0000-4000-8000-000000000003'::uuid), ('77777777-0000-4000-8000-000000000001'::uuid) $$,
  'teste 1 e 3: o feed tem as visitas públicas e "seguidores" de B, já publicadas, em ordem de data; nem a "só eu", nem a futura, nem as de C, nem as próprias'
);
select is((select count(*)::int from public.feed_visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 0, 'as próprias visitas ficam no Diário, não no feed');
select throws_ok($$ select publish_at from public.feed_visits $$, '42703', null, 'a view não expõe a data de publicação');
select results_eq(
  $$ select name, people, photo_id from public.trending_places() $$,
  $$ values ('Lanchonete de Teste', 3, '66666666-0000-4000-8000-000000000001'::uuid) $$,
  'Em alta: só a Lanchonete, com 3 pessoas (B, C e A) em visitas públicas recentes; o Café tem só C em pública (a de B é "seguidores", a de A também); a Praça tem só "só eu" e futura; a foto é a da visita pública'
);
select is(
  (select city_name from public.trending_places() limit 1),
  'Cidade de Casa', 'o "Em alta" é da cidade de residência de quem vê'
);

-- A janela e o mínimo são parâmetros: com janela de 60 dias e mínimo 1, entram mais lugares
reset role;
update public.app_parameters set value = '60' where key = 'trending_window_days';
update public.app_parameters set value = '1' where key = 'trending_min_people';
set local role authenticated;
select results_eq(
  $$ select name, people from public.trending_places() $$,
  $$ values ('Lanchonete de Teste', 3), ('Café de Teste', 1) $$,
  'com outros parâmetros, a lista muda: a Praça segue fora, porque só tem "só eu" e futura'
);
reset role;
update public.app_parameters set value = '28' where key = 'trending_window_days';
update public.app_parameters set value = '2' where key = 'trending_min_people';
set local role authenticated;

-- B, que não segue ninguém: feed vazio; "Em alta" igual, porque é da cidade e não de quem segue
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is_empty($$ select * from public.feed_visits $$, 'quem não segue ninguém tem o feed vazio');
select results_eq(
  $$ select name, people from public.trending_places() $$,
  $$ values ('Lanchonete de Teste', 3) $$,
  'o "Em alta" não depende de quem a pessoa segue'
);

-- C mora na cidade distante: vê o "Em alta" de lá, que não chega ao mínimo
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select is_empty($$ select * from public.trending_places() $$, 'na cidade distante, nenhum lugar chega a 2 pessoas');

-- D pediu para seguir B e ainda espera: o feed não traz nada de B
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';
select is_empty($$ select * from public.feed_visits $$, 'teste 3: o pedido pendente não enche o feed');

-- A view não aceita escrita
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select throws_ok(
  $$ insert into public.feed_visits (id, user_id, place_id, visited_on, rating) values (gen_random_uuid(), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date, 4) $$,
  '42501', null, 'ninguém escreve pela view do feed'
);
select throws_ok($$ delete from public.feed_visits $$, '42501', null, 'ninguém apaga pela view do feed');

-- A deixa de seguir B: o feed esvazia na hora
delete from public.follows where followee_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
select is_empty($$ select * from public.feed_visits $$, 'sem seguir ninguém, o feed esvazia');
select is((select count(*)::int from public.visits where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'), 2, 'as visitas públicas de B continuam visíveis fora do feed; a "seguidores" não');

select * from finish();
rollback;

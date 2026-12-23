-- Aviso do pipeline (Fatia 10, Entrega 2; seção 10, "removed"): um lugar que sumiu da base conta
-- como um aviso "fechou de vez" sem pessoa, que ninguém vê pela API e que entra na mesma conta dos
-- avisos das pessoas (D2).
begin;
select plan(13);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com');
insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 4,4 4,4 0,0 0)))');
insert into public.cities (id, name, state, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Casa', 'TT', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-home-city');
insert into public.profiles_private (user_id, home_city_id, age_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000001', now());
insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a');
insert into public.places (id, name, location, city_id, category, is_visitable, is_sensitive, status, gers_id, visible_at) values
  ('88888888-0000-4000-8000-000000000001', 'Bar Sumido', 'SRID=4326;POINT(0.1 0.1)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'active', 'f-01', '-infinity'),
  ('88888888-0000-4000-8000-000000000002', 'Bar Vivo', 'SRID=4326;POINT(0.2 0.2)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'active', 'f-02', '-infinity');
-- A já usa o app: três visitas, o mínimo para avisar.
insert into public.visits (user_id, place_id, visited_on, rating, visibility)
select 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000002', current_date - n, 4, 'public' from generate_series(1, 3) as n;
delete from public.events;

-- O pipeline (dono do banco) grava o aviso sem pessoa.
select lives_ok(
  $$ insert into public.place_flags (place_id, kind, source) values ('88888888-0000-4000-8000-000000000001', 'closed_permanently', 'import') $$,
  'o pipeline avisa que o lugar sumiu da base'
);
select throws_ok(
  $$ insert into public.place_flags (place_id, kind, source) values ('88888888-0000-4000-8000-000000000001', 'closed_permanently', 'import') $$,
  '23505', null, 'um aviso do pipeline por lugar'
);
select throws_ok(
  $$ insert into public.place_flags (place_id, user_id, kind, source) values ('88888888-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'closed_permanently', 'import') $$,
  '23514', null, 'aviso do pipeline não tem pessoa'
);
select throws_ok(
  $$ insert into public.place_flags (place_id, kind, source) values ('88888888-0000-4000-8000-000000000001', 'closed_permanently', 'user') $$,
  '23514', null, 'aviso de pessoa tem pessoa'
);
select throws_ok(
  $$ insert into public.place_flags (place_id, kind, source) values ('88888888-0000-4000-8000-000000000001', 'moved', 'import') $$,
  '23514', null, 'o pipeline só avisa "fechou de vez"'
);
select is((select count(*)::int from public.events where name = 'place_flagged'), 0, 'o aviso do pipeline não é evento de pessoa');
select is((select status from public.place_flags where place_id = '88888888-0000-4000-8000-000000000001' and source = 'import'), 'pending', 'o aviso começa pendente');

-- A, logada: não vê o aviso do pipeline; o aviso dela soma com o do pipeline e fecha o lugar (2 avisos).
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select is((select count(*)::int from public.place_flags where place_id = '88888888-0000-4000-8000-000000000001'), 0, 'ninguém vê o aviso do pipeline pela API');
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000001', 'closed_permanently') $$, 'A também avisa que fechou');
select is((select status from public.places where id = '88888888-0000-4000-8000-000000000001'), 'closed', 'dois avisos, um deles do pipeline, fecham o lugar');
select is((select jsonb_array_length(public.export_my_data() -> 'place_flags')), 1, 'a exportação de A traz só o aviso dela');
reset role;
select is((select status from public.place_flags where place_id = '88888888-0000-4000-8000-000000000001' and source = 'import'), 'confirmed', 'o aviso do pipeline foi confirmado junto');

-- A auditoria da importação guarda a origem das mudanças.
select throws_ok(
  $$ insert into public.overture_imports (release, source) values ('2026-12-16.0', 'palpite') $$,
  '23514', null, 'a origem é snapshot ou changelog'
);

select * from finish();
rollback;

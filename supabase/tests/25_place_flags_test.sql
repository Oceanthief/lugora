-- Informar problema (D2 e D3): quem avisa, o que fecha um lugar, o que corrige a categoria e o que
-- cada pessoa consegue ver.
begin;
select plan(66);

-- A, B e C têm 3 visitas, o mínimo para avisar. D só concluiu o cadastro. E nem isso.
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c@example.com'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'd@example.com'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'e@example.com');

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))');
insert into public.cities (id, name, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Teste', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-city');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at)
select id, '99999999-0000-4000-8000-000000000001', now() from auth.users where email in ('a@example.com', 'b@example.com', 'c@example.com', 'd@example.com');
insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Pessoa C', 'teste_c'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Pessoa D', 'teste_d');

insert into public.places (id, name, location, city_id, category, is_visitable, is_sensitive, status, gers_id, visible_at) values
  ('88888888-0000-4000-8000-000000000001', 'Praça das Visitas', 'SRID=4326;POINT(0.1 0.1)', '99999999-0000-4000-8000-000000000001', 'plaza', true, false, 'active', 'f-01', '-infinity'),
  ('88888888-0000-4000-8000-000000000002', 'Bar Nunca Visitado', 'SRID=4326;POINT(0.2 0.2)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'active', 'f-02', '-infinity'),
  ('88888888-0000-4000-8000-000000000003', 'Bar com Visita Nova', 'SRID=4326;POINT(0.3 0.3)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'active', 'f-03', '-infinity'),
  ('88888888-0000-4000-8000-000000000004', 'Bar Parado', 'SRID=4326;POINT(0.4 0.4)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'active', 'f-04', '-infinity'),
  ('88888888-0000-4000-8000-000000000005', 'Bar da Visita Escondida', 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'active', 'f-05', '-infinity'),
  ('88888888-0000-4000-8000-000000000006', 'Bar da Data Antiga', 'SRID=4326;POINT(0.6 0.6)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'active', 'f-06', '-infinity'),
  ('88888888-0000-4000-8000-000000000007', 'Falso Local Histórico', 'SRID=4326;POINT(0.7 0.7)', '99999999-0000-4000-8000-000000000001', 'historic_site', true, false, 'active', 'f-07', '-infinity'),
  ('88888888-0000-4000-8000-000000000008', 'Hospital de Teste', 'SRID=4326;POINT(0.8 0.8)', '99999999-0000-4000-8000-000000000001', 'hospital', false, true, 'active', 'f-08', '-infinity'),
  ('88888888-0000-4000-8000-000000000009', 'Condomínio de Teste', 'SRID=4326;POINT(0.9 0.9)', '99999999-0000-4000-8000-000000000001', 'residential', false, false, 'active', 'f-09', '-infinity'),
  ('88888888-0000-4000-8000-000000000010', 'Lugar que Ainda Não Apareceu', 'SRID=4326;POINT(0.15 0.15)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'active', 'f-10', 'infinity'),
  ('88888888-0000-4000-8000-000000000011', 'Lugar Mesclado', 'SRID=4326;POINT(0.25 0.25)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'merged', 'f-11', '-infinity'),
  ('88888888-0000-4000-8000-000000000012', 'Bar sem Categoria', 'SRID=4326;POINT(0.35 0.35)', '99999999-0000-4000-8000-000000000001', null, true, false, 'active', 'f-12', '-infinity'),
  ('88888888-0000-4000-8000-000000000013', 'Bar do Segredo', 'SRID=4326;POINT(0.45 0.45)', '99999999-0000-4000-8000-000000000001', 'bar', true, false, 'active', 'f-13', '-infinity');

insert into public.visits (user_id, place_id, visited_on, rating, visibility)
select person.id, '88888888-0000-4000-8000-000000000001', current_date - n, 4, 'public'
from auth.users as person cross join generate_series(1, 3) as n
where person.email in ('a@example.com', 'b@example.com', 'c@example.com');

-- Uma visita antiga de verdade: de C, registrada e publicada há 8 meses, em três lugares.
insert into public.visits (user_id, place_id, visited_on, rating, visibility)
select 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', id, current_date - 240, 4, 'public'
from public.places where gers_id in ('f-04', 'f-05');
update public.visits set created_at = now() - interval '240 days', publish_at = now() - interval '239 days' where visited_on = current_date - 240;

create function pg_temp.status_of(p_gers_id text) returns text language sql as $$
  select status from public.places where gers_id = p_gers_id;
$$;

-- Quem pode avisar
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'closed_permanently') $$, '42501', null, 'visitante não avisa');
select throws_ok($$ select place_id from public.place_flags $$, '42501', null, 'visitante não lê avisos');
set local role authenticated;
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'closed_permanently') $$, 'P0001', 'signup_required', 'sem concluir o cadastro, não avisa');
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'closed_permanently') $$, 'P0001', 'not_enough_visits', 'aceite: com menos de 3 visitas, não avisa');

-- O que o banco recusa
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'inventado') $$, 'P0001', 'invalid_flag_kind', 'tipo que não existe');
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', null) $$, 'P0001', 'invalid_flag_kind', 'nem tipo vazio');
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'wrong_category') $$, 'P0001', 'invalid_place_category', 'categoria errada pede a categoria certa');
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'wrong_category', 'residential') $$, 'P0001', 'invalid_place_category', 'residencial não é uma sugestão possível');
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'wrong_category', 'bar') $$, 'P0001', 'same_place_category', 'a categoria que já vale não é uma correção');
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000009', 'wrong_category', 'bar') $$, 'P0001', 'place_not_visitable', 'ninguém transforma um condomínio em lugar para visitar');
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000011', 'closed_permanently') $$, 'P0001', 'place_not_found', 'lugar mesclado não recebe aviso');
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000010', 'closed_permanently') $$, 'P0001', 'place_not_found', 'um lugar que ainda não apareceu responde como se não existisse');
select throws_ok($$ select public.flag_place('77777777-0000-4000-8000-000000000000', 'closed_permanently') $$, 'P0001', 'place_not_found', 'igual a um lugar que não existe');

-- Fechar: 2 pessoas diferentes
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'closed_permanently') $$, 'A avisa que o bar fechou');
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'closed_permanently') $$, 'A avisa de novo');
select is(pg_temp.status_of('f-02'), 'active', 'lugar que nunca teve visita não fecha com uma pessoa só, mesmo repetindo (ADR 0014)');
select results_eq($$ select place_id, kind from public.place_flags $$, $$ values ('88888888-0000-4000-8000-000000000002'::uuid, 'closed_permanently') $$, 'A vê o próprio aviso, uma vez só');
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is_empty($$ select place_id from public.place_flags $$, 'B não sabe que A avisou');
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'closed_temporarily') $$, 'B avisa que fechou por um tempo');
select is(pg_temp.status_of('f-02'), 'active', '"fechou temporariamente" não conta para fechar');
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'closed_permanently') $$, 'B avisa que fechou de vez');
select is(pg_temp.status_of('f-02'), 'closed', 'aceite: 2 avisos de pessoas diferentes fecham o lugar');
select is_empty($$ select id from public.search_places('bar nunca visitado') where name = 'Bar Nunca Visitado' $$, 'aceite: ele sai da busca');
select throws_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000002', 'moved') $$, 'P0001', 'place_not_found', 'lugar fechado não recebe mais avisos');

-- Uma visita nova cancela a pendência
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000003', 'closed_permanently') $$, 'A avisa que outro bar fechou');
reset role;
set local request.jwt.claims = '';
update public.place_flags set created_at = now() - interval '3 days' where place_id = '88888888-0000-4000-8000-000000000003';
insert into public.visits (user_id, place_id, visited_on, rating, visibility) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '88888888-0000-4000-8000-000000000003', current_date - 1, 4, 'public');
update public.visits set publish_at = now() - interval '1 second' where place_id = '88888888-0000-4000-8000-000000000003';
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000003', 'closed_permanently') $$, 'B avisa depois da visita de C');
select is(pg_temp.status_of('f-03'), 'active', 'aceite: a visita depois do aviso de A cancela a pendência, e o de B fica sozinho');
reset role;
select results_eq(
  $$ select user_id, status from public.place_flags where place_id = '88888888-0000-4000-8000-000000000003' order by user_id $$,
  $$ values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid, 'canceled'), ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'pending') $$,
  'o banco guarda o que aconteceu com cada aviso'
);

-- 1 aviso basta se o lugar já teve visita, mas nenhuma nos últimos 6 meses
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000004', 'closed_permanently') $$, 'A avisa que um bar parado fechou');
select is(pg_temp.status_of('f-04'), 'closed', 'com visita só de 8 meses atrás, 1 aviso fecha');

-- Uma visita escondida não muda a resposta, nem depois do prazo: "só eu" nunca aparece para os outros
reset role;
set local request.jwt.claims = '';
insert into public.visits (user_id, place_id, visited_on, rating, visibility) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000005', current_date, 4, 'private');
update public.visits set publish_at = now() - interval '1 second' where place_id = '88888888-0000-4000-8000-000000000005' and visibility = 'private';
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000005', 'closed_permanently') $$, 'A avisa num bar com uma visita "só eu" de hoje');
select is(pg_temp.status_of('f-05'), 'closed', 'ele fecha do mesmo jeito: não fechar contaria a visita escondida');

select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000013', 'closed_permanently') $$, 'A avisa que o Bar do Segredo fechou');
reset role;
set local request.jwt.claims = '';
update public.place_flags set created_at = now() - interval '3 days' where place_id = '88888888-0000-4000-8000-000000000013';
insert into public.visits (user_id, place_id, visited_on, rating, visibility) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '88888888-0000-4000-8000-000000000013', current_date - 1, 4, 'private');
update public.visits set publish_at = now() - interval '1 second' where place_id = '88888888-0000-4000-8000-000000000013';
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000013', 'closed_permanently') $$, 'B avisa depois de uma visita "só eu" de C');
select is(pg_temp.status_of('f-13'), 'closed', 'a visita "só eu" não cancela a pendência: cancelar a revelaria');
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

-- Registrar hoje uma visita com data antiga não abre o atalho
select lives_ok($$ select public.create_visit('88888888-0000-4000-8000-000000000006', current_date - 300, 4, '{}', 'public') $$, 'A registra uma visita do ano passado');
select lives_ok($$ select public.publish_visit_now((select id from public.visits where place_id = '88888888-0000-4000-8000-000000000006')) $$, 'e a publica');
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000006', 'closed_permanently') $$, 'A avisa que fechou');
select is(pg_temp.status_of('f-06'), 'active', 'A não consegue fechar sozinha');

-- Categoria errada (D3)
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000007', 'wrong_category', 'hotel') $$, 'A sugere hotel');
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000007', 'wrong_category', 'museum') $$, 'B sugere museu');
select is((select category_override from public.places where gers_id = 'f-07'), null, 'sugestões diferentes não corrigem');
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000007', 'wrong_category', 'hotel') $$, 'B muda de ideia e sugere hotel');
select results_eq(
  $$ select category, category_override, is_visitable, is_sensitive from public.places where gers_id = 'f-07' $$,
  $$ values ('historic_site', 'hotel', true, false) $$,
  '2 sugestões iguais corrigem, e a categoria da base continua guardada'
);
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000012', 'wrong_category', 'health_care') $$, 'B sugere uma categoria de saúde para um lugar sem categoria');
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000008', 'wrong_category', 'bar') $$, 'B diz que o hospital é um bar');
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000012', 'wrong_category', 'health_care') $$, 'A concorda sobre a saúde');
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000008', 'wrong_category', 'bar') $$, 'A concorda sobre o bar');
select is((select is_sensitive from public.places where gers_id = 'f-12'), true, 'a correção liga a proteção de lugar sensível (D5)');
select results_eq(
  $$ select category_override, is_sensitive from public.places where gers_id = 'f-08' $$,
  $$ values ('bar', true) $$,
  'mas nunca a desliga: as visitas continuam nascendo "só eu"'
);

-- O que a API não deixa fazer nem ver
select throws_ok($$ insert into public.place_flags (place_id, user_id, kind) values ('88888888-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'moved') $$, '42501', null, 'ninguém grava um aviso direto, nem em nome de outra pessoa');
select throws_ok($$ update public.place_flags set status = 'confirmed' $$, '42501', null, 'ninguém muda um aviso');
select throws_ok($$ delete from public.place_flags $$, '42501', null, 'ninguém apaga um aviso');
select throws_ok($$ select status from public.place_flags $$, '42501', null, 'o andamento não sai: "cancelado" diria que houve visita depois');
select throws_ok($$ select user_id from public.place_flags $$, '42501', null, 'quem avisou não sai');
select throws_ok($$ select * from private.place_reviews $$, '42501', null, 'a lista de revisão não sai pela API');

-- A memória fica (D2)
select lives_ok($$ select public.create_visit('88888888-0000-4000-8000-000000000004', current_date, 4, '{}', 'public') $$, 'A visita o bar parado: ele reabriu');
select lives_ok($$ select public.publish_visit_now((select id from public.visits where place_id = '88888888-0000-4000-8000-000000000004' and user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')) $$, 'e publica a visita');
select results_eq(
  $$ select name, is_closed from public.my_visited_places() where place_id in ('88888888-0000-4000-8000-000000000001', '88888888-0000-4000-8000-000000000004') order by name $$,
  $$ values ('Bar Parado', true), ('Praça das Visitas', false) $$,
  'aceite: no histórico, o lugar fechado continua, com o selo'
);

-- A lista de revisão
reset role;
-- No teste, tudo acontece no mesmo instante: o fechamento recua um minuto para a visita vir depois.
update public.place_flags set resolved_at = now() - interval '1 minute' where place_id = '88888888-0000-4000-8000-000000000004';
select results_eq(
  $$ select reason, name, flags from private.place_reviews order by reason, name $$,
  $$ values ('reopened', 'Bar Parado', 0), ('still_sensitive', 'Hospital de Teste', 0) $$,
  'a visita depois do fechamento abre a revisão "reabriu?", e o hospital corrigido também espera'
);
set local role authenticated;
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000001', 'moved') $$, 'A avisa que a praça mudou de endereço');
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select lives_ok($$ select public.flag_place('88888888-0000-4000-8000-000000000001', 'moved') $$, 'B também');
select is(pg_temp.status_of('f-01'), 'active', 'o aviso de mudança não altera o lugar');
reset role;
select results_eq(
  $$ select name, flags from private.place_reviews where reason = 'moved' $$,
  $$ values ('Praça das Visitas', 2) $$,
  'ele fica guardado para revisão'
);

-- Conta apagada: os avisos dela somem, e o que já mudou fica.
delete from auth.users where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is_empty($$ select 1 from public.place_flags where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$, 'apagar a conta apaga os avisos dela');
select is(pg_temp.status_of('f-02'), 'closed', 'e o lugar continua fechado');

select * from finish();
rollback;

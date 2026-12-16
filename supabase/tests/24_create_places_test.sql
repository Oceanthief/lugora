-- Criar um lugar que não existe na base (D4 e D6): quem pode, o que o banco decide sozinho, a
-- verificação e os limites.
begin;
select plan(65);

-- A consentiu com a localização; B nunca respondeu; C consentiu e retirou; D não concluiu o cadastro.
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c@example.com'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'd@example.com');

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,2 1,2 0,0 0)))');

insert into public.cities (id, name, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Teste', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-city'),
  ('99999999-0000-4000-8000-000000000002', 'Cidade Vizinha', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((1 0,1 1,2 1,2 0,1 0)))', 'test-city-2');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at)
select id, '99999999-0000-4000-8000-000000000001', now() from auth.users where email in ('a@example.com', 'b@example.com', 'c@example.com');

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Pessoa C', 'teste_c');

insert into public.consents (user_id, purpose, policy_version, granted, created_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'precise_location', 'teste-1', true, now()),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'precise_location', 'teste-1', true, now() - interval '2 days'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'precise_location', 'teste-2', false, now() - interval '1 day');

-- 0,001 grau perto do equador é cerca de 111 m.
insert into public.places (id, name, other_names, location, city_id, category, is_visitable, status, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Bar do Zé', null, 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', 'bar', true, 'active', 'test-bar'),
  ('88888888-0000-4000-8000-000000000002', 'Posto Centro', 'Cantina Aurora', 'SRID=4326;POINT(0.5002 0.5)', '99999999-0000-4000-8000-000000000001', 'restaurant', true, 'active', 'test-other-name'),
  ('88888888-0000-4000-8000-000000000003', 'Bar do Zeca Fechado', null, 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', 'bar', true, 'closed', 'test-closed'),
  ('88888888-0000-4000-8000-000000000004', 'Bar do Zé', null, 'SRID=4326;POINT(0.502 0.5)', '99999999-0000-4000-8000-000000000001', 'bar', true, 'active', 'test-far-bar');

-- O limite do dia tem o teste dele, no fim.
update public.app_parameters set value = '100' where key = 'place_create_daily_limit';
update public.tags set is_active = false where id = 'with_family';

create temporary table fx (label text primary key, id uuid, visibility text, publish_on date, place_id uuid, is_verified boolean);
grant select, insert on fx to authenticated;

-- O que o banco conta num erro: a API manda esse texto para quem chamou.
create function pg_temp.error_detail(p_sql text) returns text language plpgsql as $$
declare
  v_detail text;
begin
  execute p_sql;
  return 'sem erro';
exception when others then
  get stacked diagnostics v_detail = pg_exception_detail;
  return v_detail;
end;
$$;

-- "Você quis dizer…?"
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

select results_eq(
  $$ select id, is_verified from public.similar_places('bar do ze', 0.5, 0.5003) $$,
  $$ values ('88888888-0000-4000-8000-000000000001'::uuid, true) $$,
  'acha o lugar parecido a 33 m, e não o de mesmo nome a 222 m nem o fechado'
);
select isnt_empty($$ select 1 from public.similar_places('Bar Zé', 0.5, 0.5) where name = 'Bar do Zé' $$, 'acha mesmo com o nome incompleto');
select isnt_empty($$ select 1 from public.similar_places('Cantina Aurora', 0.5, 0.5) where name = 'Posto Centro' $$, 'acha pelo outro nome de um registro mesclado');
select is_empty($$ select 1 from public.similar_places('Livraria Nova', 0.5, 0.5) $$, 'nome diferente não traz nada');
select is_empty($$ select 1 from public.similar_places('Bar do Zé', 999, 999) $$, 'uma posição impossível não traz nada, sem erro');

-- A cria longe do lugar: não verificado
insert into fx select 'a_pendente', * from public.create_visit_at_new_place('  Bar   Teste ', 'bar', 0.3, 0.3, current_date, 4.5, '{with_friends}');

select results_eq(
  $$ select visibility, is_verified from fx where label = 'a_pendente' $$,
  $$ values ('public', false) $$,
  'sem GPS, o lugar nasce não verificado, e a visita segue o padrão do perfil'
);
select results_eq(
  $$ select name, city_id, category, is_visitable, is_sensitive, status from public.places where id = (select place_id from fx where label = 'a_pendente') $$,
  $$ values ('Bar Teste', '99999999-0000-4000-8000-000000000001'::uuid, 'bar', true, false, 'pending') $$,
  'o banco acha a cidade pelo ponto e as marcas pela categoria, e limpa os espaços do nome'
);
select isnt_empty(
  $$ select 1 from public.visit_tags where visit_id = (select id from fx where label = 'a_pendente') and tag_id = 'with_friends' $$,
  'a visita leva as ocasiões'
);

reset role;
select results_eq(
  $$ select origin, created_by, verified_by from public.places where id = (select place_id from fx where label = 'a_pendente') $$,
  $$ values ('user', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid, null::text) $$,
  'o banco guarda a origem e quem criou'
);
set local role authenticated;

-- Antes do prazo da visita: só quem já foi ao lugar o vê (seção 7.5)
select lives_ok(
  $$ select public.create_visit((select place_id from fx where label = 'a_pendente'), current_date, 4) $$,
  'quem criou pode voltar ao lugar não verificado'
);
select results_eq(
  $$ select is_verified from public.search_places('bar teste') where id = (select place_id from fx where label = 'a_pendente') $$,
  $$ values (false) $$,
  'quem criou vê o lugar na hora, e a segunda visita dela não o verifica'
);

set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is_empty($$ select 1 from public.places where name = 'Bar Teste' $$, 'para os outros, o lugar ainda não existe');
select is_empty($$ select 1 from public.search_places('bar teste') where name = 'Bar Teste' $$, 'nem na busca');
select is_empty($$ select 1 from public.similar_places('Bar Teste', 0.3, 0.3) $$, 'nem em "Você quis dizer…?"');
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
insert into public.lists (kind) values ('want_to_go');
select throws_ok(
  $$ insert into public.list_items (list_id, place_id) select list.id, fx.place_id from public.lists as list, fx where fx.label = 'a_pendente' $$,
  '42501', null, 'nem no "Quero ir"'
);

-- Errar de propósito não revela o lugar: a linha recusada traria o id dele
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is(
  pg_temp.error_detail($$ select public.create_visit_at_new_place('Bar Teste', 'bar', 0.3, 0.3, current_date, 4.3) $$),
  '', 'uma nota inválida não devolve os detalhes da linha'
);
select is(
  pg_temp.error_detail($$ select public.create_visit_at_new_place('Bar Teste', 'bar', 0.3, 0.3, current_date, null) $$),
  '', 'nem uma nota vazia'
);

-- Amigos juntos no lugar novo: o mesmo nome entra no mesmo lugar, e a resposta é a de um lugar novo
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
insert into fx select 'b_junto', * from public.create_visit_at_new_place('bar teste', 'health_care', 0.3, 0.3002, current_date, 3);
select is((select place_id from fx where label = 'b_junto'), (select place_id from fx where label = 'a_pendente'), 'a visita entra no lugar que já existe');
select results_eq(
  $$ select visibility, is_verified from fx where label = 'b_junto' $$,
  $$ values ('private', false) $$,
  'a resposta é a mesma de um lugar novo, e vale a proteção da categoria que a pessoa escolheu'
);
select results_eq(
  $$ select name, is_verified from public.search_places('bar teste') where id = (select place_id from fx where label = 'a_pendente') $$,
  $$ values ('Bar Teste', false) $$,
  'quem registrou visita passa a ver o lugar, ainda não verificado'
);
select throws_ok(
  $$ select public.create_visit_at_new_place('Bar Teste', 'bar', 0.3, 0.3, current_date, 3) $$,
  'P0001', 'place_already_exists', 'quem já vê o lugar é mandado para a busca'
);
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select results_eq(
  $$ select is_verified from public.search_places('bar teste') where id = (select place_id from fx where label = 'a_pendente') $$,
  $$ values (false) $$,
  'o selo não some na hora: quem criou não descobre que outra pessoa registrou'
);
select is_empty($$ select 1 from public.place_confirmations $$, 'nem pela tabela de confirmações');
select throws_ok($$ select effective_at from public.place_confirmations $$, '42501', null, 'a hora da confirmação não sai pela API');
select throws_ok(
  $$ insert into public.place_confirmations (place_id, effective_at) select place_id, now() from fx where label = 'a_pendente' $$,
  '42501', null, 'ninguém confirma um lugar pela API'
);
select throws_ok($$ update public.place_confirmations set effective_at = now() $$, '42501', null, 'nem antecipa a confirmação');
select throws_ok($$ delete from public.place_confirmations $$, '42501', null, 'nem apaga');

-- "Publicar agora": o lugar aparece junto com a visita
select lives_ok($$ select public.publish_visit_now((select id from fx where label = 'a_pendente')) $$, 'quem criou publica a visita');
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select results_eq(
  $$ select is_verified from public.search_places('bar teste') where id = (select place_id from fx where label = 'a_pendente') $$,
  $$ values (false) $$,
  'aceite: outra pessoa acha o lugar, com o selo de não verificado'
);
select isnt_empty($$ select 1 from public.visits where id = (select id from fx where label = 'a_pendente') $$, 'a visita e o lugar aparecem juntos');

-- O prazo da visita da segunda pessoa passa (aqui, o banco antecipa a hora): o lugar fica verificado
reset role;
update public.visits set publish_at = now() - interval '1 second' where id = (select id from fx where label = 'b_junto');
set local role authenticated;
select results_eq(
  $$ select is_verified from public.search_places('bar teste') where id = (select place_id from fx where label = 'a_pendente') $$,
  $$ values (true) $$,
  'passado o prazo da visita da segunda pessoa, mesmo "só eu", o lugar fica verificado (D6)'
);
select is_empty($$ select 1 from public.visits where id = (select id from fx where label = 'b_junto') $$, 'e a visita "só eu" continua escondida');

-- Numa viagem: o lugar espera a viagem acabar, mesmo quando ela continua
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
insert into fx select 'a_viagem', * from public.create_visit_at_new_place('Pousada Nova', 'hotel', 0.5, 1.5, current_date, 4);
reset role;
select is(
  (select visible_at from public.places where id = (select place_id from fx where label = 'a_viagem')),
  (select closes_at from public.trips where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'na viagem, o lugar aparece quando ela acaba'
);
update public.trips set closes_at = now() + interval '9 days' where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is(
  (select visible_at from public.places where id = (select place_id from fx where label = 'a_viagem')),
  now() + interval '9 days',
  'se a viagem continua, o lugar espera junto'
);
set local role authenticated;

-- A segunda pessoa publica antes de quem criou: o lugar aparece, mas ainda não diz que houve outra visita
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
insert into fx select 'b_viagem', * from public.create_visit_at_new_place('Pousada Nova', 'hotel', 0.5, 1.5, current_date, 4);
select lives_ok($$ select public.publish_visit_now((select id from fx where label = 'b_viagem')) $$, 'a segunda pessoa publica primeiro');
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select results_eq(
  $$ select is_verified from public.search_places('pousada nova') where name = 'Pousada Nova' $$,
  $$ values (false) $$,
  'o lugar aparece ainda não verificado: a confirmação espera também a visita de quem criou'
);
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select lives_ok(
  $$ select public.close_trip((select id from public.trips where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')) $$,
  'a pessoa encerra a viagem'
);
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select results_eq(
  $$ select is_verified from public.search_places('pousada nova') where name = 'Pousada Nova' $$,
  $$ values (true) $$,
  'com as duas visitas publicadas, o lugar fica verificado'
);

-- O GPS
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
insert into fx select 'a_gps', * from public.create_visit_at_new_place('Café no Local', 'cafe', 0.31, 0.31, current_date, 4, '{}', null, 0.3105, 0.31);
insert into fx select 'a_longe', * from public.create_visit_at_new_place('Café de Longe', 'cafe', 0.32, 0.32, current_date, 4, '{}', null, 0.322, 0.32);
select is((select is_verified from fx where label = 'a_gps'), true, 'a 55 m do ponto, com o consentimento, o lugar nasce verificado');
select is((select is_verified from fx where label = 'a_longe'), false, 'a 222 m, não');

set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
insert into fx select 'b_sem_consentimento', * from public.create_visit_at_new_place('Sorvete da B', 'ice_cream', 0.33, 0.33, current_date, 4, '{}', null, 0.33, 0.33);
select is((select is_verified from fx where label = 'b_sem_consentimento'), false, 'sem o consentimento, a posição é ignorada (seção 9.1)');
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
insert into fx select 'c_retirou', * from public.create_visit_at_new_place('Pizzaria da C', 'pizzeria', 0.34, 0.34, current_date, 4, '{}', null, 0.34, 0.34);
select is((select is_verified from fx where label = 'c_retirou'), false, 'vale a resposta mais recente: quem retirou não verifica pelo GPS');

-- Categoria sensível (D5) e cidade vizinha
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
insert into fx select 'a_igreja', * from public.create_visit_at_new_place('Igreja Nova', 'place_of_worship', 0.35, 1.5, current_date, 4);
select is((select visibility from fx where label = 'a_igreja'), 'private', 'lugar novo de categoria sensível: a visita nasce "só eu"');
select results_eq(
  $$ select city_id, is_sensitive, is_visitable from public.places where id = (select place_id from fx where label = 'a_igreja') $$,
  $$ values ('99999999-0000-4000-8000-000000000002'::uuid, true, false) $$,
  'o lugar sensível ganha a marca, na cidade certa'
);

-- Duplicata exata (D4)
select throws_ok(
  $$ select public.create_visit_at_new_place('BAR DO ZÉ!', 'bar', 0.5, 0.5003, current_date, 4) $$,
  'P0001', 'place_already_exists', 'mesmo nome a até 50 m é o mesmo lugar, sem contar acento, maiúscula e pontuação'
);
select lives_ok(
  $$ select public.create_visit_at_new_place('Bar do Zé', 'bar', 0.5, 0.501, current_date, 4) $$,
  'mesmo nome a mais de 50 m é outra unidade'
);

-- O que o banco recusa
select throws_ok($$ select public.create_visit_at_new_place('!!', 'bar', 0.4, 0.4, current_date, 4) $$, 'P0001', 'invalid_place_name', 'nome sem letra nem número');
select throws_ok($$ select public.create_visit_at_new_place(repeat('a', 101), 'bar', 0.4, 0.4, current_date, 4) $$, 'P0001', 'invalid_place_name', 'nome com mais de 100 caracteres');
select throws_ok($$ select public.create_visit_at_new_place(E'Bar \u202Eoirártnoc', 'bar', 0.4, 0.4, current_date, 4) $$, 'P0001', 'invalid_place_name', 'nome com caractere invisível que inverte o texto');
select throws_ok($$ select public.create_visit_at_new_place('Condomínio Novo', 'residential', 0.4, 0.4, current_date, 4) $$, 'P0001', 'invalid_place_category', 'residencial não é uma categoria que se escolhe');
select throws_ok($$ select public.create_visit_at_new_place('Bar Novo', 'bar', 'NaN', 0.4, current_date, 4) $$, 'P0001', 'invalid_place_position', 'posição que não é número');
select throws_ok($$ select public.create_visit_at_new_place('Bar no Mar', 'bar', 50, 50, current_date, 4) $$, 'P0001', 'place_outside_cities', 'ponto fora das cidades que o banco conhece');
select throws_ok($$ select public.create_visit_at_new_place('Bar Novo', 'bar', 0.4, 0.4, current_date, 4, '{with_family}') $$, 'P0001', 'invalid_tag', 'etiqueta fora de uso');

-- Tudo ou nada
select throws_ok($$ select public.create_visit_at_new_place('Bar da Nota Errada', 'bar', 0.4, 0.4, current_date, 4.3) $$, '23514', null, 'a visita passa pelas mesmas regras: nota de meio em meio');
select is_empty($$ select 1 from public.places where name = 'Bar da Nota Errada' $$, 'se a visita falha, o lugar também não fica');

-- Quem não pode
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';
select throws_ok($$ select public.create_visit_at_new_place('Bar Novo', 'bar', 0.4, 0.4, current_date, 4) $$, 'P0001', 'signup_required', 'sem concluir o cadastro, não cria lugar');

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select public.create_visit_at_new_place('Bar Novo', 'bar', 0.4, 0.4, current_date, 4) $$, '42501', null, 'visitante não cria lugar');
select throws_ok($$ select id from public.similar_places('Bar', 0.5, 0.5) $$, '42501', null, 'visitante não procura parecidos');
reset role;

-- Usuário de confiança (D6): aqui, 2 lugares verificados bastam.
update public.app_parameters set value = '2' where key = 'trusted_user_min_places';
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
insert into fx select 'a_confianca', * from public.create_visit_at_new_place('Padaria da Confiança', 'bakery', 0.41, 0.41, current_date, 4);
select is((select is_verified from fx where label = 'a_confianca'), true, 'com lugares verificados em número suficiente, o próximo nasce verificado');
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
insert into fx select 'b_sem_confianca', * from public.create_visit_at_new_place('Padaria da B', 'bakery', 0.42, 0.42, current_date, 4);
select is((select is_verified from fx where label = 'b_sem_confianca'), false, 'quem não tem, não');
reset role;

update public.places set status = 'merged', merged_into_id = '88888888-0000-4000-8000-000000000001'
where id = (select place_id from fx where label = 'a_longe');
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
insert into fx select 'a_perdeu', * from public.create_visit_at_new_place('Padaria Depois', 'bakery', 0.43, 0.43, current_date, 4);
select is((select is_verified from fx where label = 'a_perdeu'), false, 'quem criou um lugar que já existia deixa de ser de confiança');
reset role;

-- O limite do dia
update public.app_parameters set value = '2' where key = 'place_create_daily_limit';
set local role authenticated;
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';
select lives_ok($$ select public.create_visit_at_new_place('Doceria da C', 'dessert_shop', 0.44, 0.44, current_date, 4) $$, 'até o limite, cria');
select throws_ok($$ select public.create_visit_at_new_place('Cervejaria da C', 'brewery', 0.45, 0.45, current_date, 4) $$, 'P0001', 'too_many_new_places', 'acima do limite do dia, o banco recusa');
reset role;
update public.places set created_at = now() - interval '25 hours' where created_by = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
set local role authenticated;
select lives_ok($$ select public.create_visit_at_new_place('Cervejaria da C', 'brewery', 0.45, 0.45, current_date, 4) $$, 'depois de 24 horas, pode de novo');
reset role;

-- Conta apagada: o lugar fica, sem dizer quem o criou.
delete from auth.users where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
select results_eq(
  $$ select distinct created_by from public.places where name in ('Pizzaria da C', 'Doceria da C', 'Cervejaria da C') $$,
  $$ values (null::uuid) $$,
  'apagar a conta tira o nome de quem criou, e o lugar fica'
);

select * from finish();
rollback;

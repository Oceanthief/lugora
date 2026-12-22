-- Configurações e direitos do titular (seção 9.1, Fatia 8): a pessoa muda o nome, a visibilidade
-- padrão, "mostrar minha cidade" e os consentimentos, mas não o @ nem a cidade de residência;
-- exporta tudo o que é dela; e exclui a conta sem sobrar linha nem arquivo.
begin;
select plan(44);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.com');

insert into public.countries (id, name, iso_code, boundary) values
  ('99999999-0000-4000-8000-000000000000', 'Terra de Teste', 'ZZ', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))');

insert into public.cities (id, name, country_id, boundary, gers_id) values
  ('99999999-0000-4000-8000-000000000001', 'Cidade de Casa', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((0 0,0 1,1 1,1 0,0 0)))', 'test-home-city'),
  ('99999999-0000-4000-8000-000000000002', 'Cidade Marcada', '99999999-0000-4000-8000-000000000000', 'SRID=4326;MULTIPOLYGON(((2 2,2 3,3 3,3 2,2 2)))', 'test-marked-city');

insert into public.profiles_private (user_id, home_city_id, age_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000001', now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '99999999-0000-4000-8000-000000000001', now());

insert into public.profiles (id, name, username) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Pessoa A', 'teste_a'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Pessoa B', 'teste_b');

-- Consentimentos do cadastro, na versão atual. A também tem uma resposta antiga, de outra versão.
insert into public.consents (user_id, purpose, policy_version, granted)
select who, purpose, (select value #>> '{}' from public.app_parameters where key = 'privacy_policy_version'), purpose in ('essential', 'precise_location')
from unnest(array['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb']::uuid[]) as who,
     unnest(array['essential', 'precise_location', 'emails']) as purpose;
insert into public.consents (user_id, purpose, policy_version, granted, created_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'analytics', 'versao-antiga', true, now() - interval '30 days');

insert into public.places (id, name, location, city_id, is_visitable, gers_id) values
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', true, 'test-snack');
-- Um lugar criado pela A no app: fica na base depois que ela sai, sem o nome dela.
insert into public.places (id, name, location, city_id, is_visitable, origin, status, created_by) values
  ('88888888-0000-4000-8000-000000000002', 'Bar Criado pela A', 'SRID=4326;POINT(0.4 0.4)', '99999999-0000-4000-8000-000000000001', true, 'user', 'pending', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');

insert into public.visits (id, user_id, place_id, visited_on, rating, visibility) values
  ('77777777-0000-4000-8000-00000000000a', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 1, 4, 'public'),
  ('77777777-0000-4000-8000-00000000000b', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000002', current_date - 2, 3, 'private'),
  ('77777777-0000-4000-8000-00000000000c', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000001', current_date - 1, 5, 'public');

insert into public.visit_tags (visit_id, tag_id)
select '77777777-0000-4000-8000-00000000000a', id from public.tags order by id limit 1;

insert into public.trips (user_id, closes_at) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', now() + interval '1 day');
insert into public.lists (id, user_id, kind) values ('66666666-0000-4000-8000-00000000000a', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'want_to_go');
insert into public.list_items (list_id, place_id, source_url) values
  ('66666666-0000-4000-8000-00000000000a', '88888888-0000-4000-8000-000000000001', 'https://example.com/post');
insert into public.marked_cities (user_id, city_id, visited_year) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '99999999-0000-4000-8000-000000000002', 2020);
insert into public.place_flags (place_id, user_id, kind) values
  ('88888888-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'closed_temporarily');
insert into public.follows (follower_id, followee_id, status) values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'active');
insert into private.api_writes (user_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');

create temporary table fx (label text primary key, id uuid, path text, thumbnail_path text, data jsonb);
grant select, insert, update on fx to authenticated;
grant select on fx to anon;

-- Uma foto da A, com os dois arquivos na pasta dela
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

with nova as (
  insert into public.photos (visit_id, width, height, alt_text)
  values ('77777777-0000-4000-8000-00000000000a', 1600, 1200, 'Fachada')
  returning id, path, thumbnail_path
)
insert into fx (label, id, path, thumbnail_path) select 'foto', id, path, thumbnail_path from nova;
insert into storage.objects (bucket_id, name, owner_id)
select 'photos', path, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' from fx where label = 'foto'
union all
select 'photos', thumbnail_path, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' from fx where label = 'foto';

-- O perfil: o nome muda; o @ e a cidade de residência, não
select lives_ok(
  $$ update public.profiles set name = 'Pessoa A Nova' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  'a pessoa muda o próprio nome'
);
select is(
  (select name from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'Pessoa A Nova',
  'o nome novo fica gravado'
);
select throws_ok(
  $$ update public.profiles set name = '   ' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  '23514',
  null,
  'o nome não pode ficar em branco, como no cadastro'
);
select throws_ok(
  $$ update public.profiles set username = 'outro_nome' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  '42501',
  null,
  'o nome de usuário não muda depois do cadastro'
);
select throws_ok(
  $$ update public.profiles_private set home_city_id = '99999999-0000-4000-8000-000000000002'
     where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  '42501',
  null,
  'a cidade de residência não muda depois do cadastro'
);
select lives_ok(
  $$ update public.profiles_private set default_visibility = 'private', show_home_city = true
     where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  'a pessoa muda a visibilidade padrão e "mostrar minha cidade"'
);
select is(
  (select default_visibility || '|' || show_home_city from public.profiles_private where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'private|true',
  'as duas escolhas ficam gravadas'
);
select throws_ok(
  $$ update public.profiles_private set default_visibility = 'todos' where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  '23514',
  null,
  'a visibilidade padrão só aceita pública, seguidores ou só eu'
);
select is_empty(
  $$ update public.profiles set name = 'Invadido' where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' returning id $$,
  'A não muda o nome da B'
);
select is_empty(
  $$ update public.profiles_private set show_home_city = true where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' returning user_id $$,
  'A não muda as escolhas da B'
);

-- Os consentimentos opcionais
select lives_ok(
  $$ select public.set_consent('precise_location', false) $$,
  'a pessoa retira o consentimento de localização'
);
select is(
  (select granted from public.consents
   where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and purpose = 'precise_location'
   order by created_at desc limit 1),
  false,
  'a resposta mais recente, a que a busca confere, passa a ser "não"'
);
select is(
  (select count(*)::int from public.consents where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and purpose = 'precise_location'),
  1,
  'na mesma versão da política, a resposta muda na mesma linha'
);
select lives_ok(
  $$ select public.set_consent('emails', true) $$,
  'a pessoa dá um consentimento que tinha recusado'
);
select is(
  (select granted from public.consents
   where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and purpose = 'emails'
   order by created_at desc limit 1),
  true,
  'o consentimento de e-mails fica dado'
);
select lives_ok(
  $$ select public.set_consent('analytics', false) $$,
  'a pessoa responde de novo um consentimento de outra versão da política'
);
select results_eq(
  $$ select policy_version = (select value #>> '{}' from public.app_parameters where key = 'privacy_policy_version'), granted
     from public.consents
     where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and purpose = 'analytics'
     order by created_at desc $$,
  $$ values (true, false), (false, true) $$,
  'a resposta da versão atual entra como a mais recente, e a antiga fica guardada'
);
select throws_ok(
  $$ select public.set_consent('essential', false) $$,
  '22023',
  'invalid_purpose',
  'o aceite da política não se retira por aqui: sem ele, só excluindo a conta'
);
select throws_ok(
  $$ select public.set_consent('precise_location', null) $$,
  '22023',
  'invalid_granted',
  'a resposta precisa ser sim ou não'
);
select is(
  (select string_agg(purpose || '=' || granted, ', ' order by purpose) from public.consents where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  null,
  'A não lê os consentimentos da B'
);

-- Os arquivos de foto da pessoa
select results_eq(
  $$ select * from public.my_photo_files() $$,
  $$ select unnest(array[(select path from fx where label = 'foto'), (select thumbnail_path from fx where label = 'foto')]) order by 1 $$,
  'A vê a lista dos próprios arquivos de foto'
);

-- Exportar os dados
update fx set data = public.export_my_data() where label = 'foto';
select is(
  (select data #>> '{profile,username}' || '|' || (data #>> '{account,email}') from fx where label = 'foto'),
  'teste_a|a@example.com',
  'a exportação traz o perfil e o e-mail da conta'
);
select is(
  (select jsonb_array_length(data -> 'visits') from fx where label = 'foto'),
  2,
  'traz as duas visitas da A, inclusive a "só eu", e nenhuma da B'
);
select ok(
  (select data #> '{visits,1}' ? 'is_resident' and data #> '{visits,1}' ? 'created_at' and data #> '{visits,1}' ? 'trip_id' from fx where label = 'foto'),
  'traz também as colunas que a API esconde, porque são da própria pessoa'
);
select is(
  (select jsonb_array_length(data #> '{visits,1,occasions}') from fx where label = 'foto'),
  1,
  'traz as ocasiões de cada visita'
);
select is(
  (select data #>> '{lists,0,items,0,source_url}' from fx where label = 'foto'),
  'https://example.com/post',
  'traz o Quero ir, com o link de onde viu'
);
select is(
  (select jsonb_array_length(data -> 'marked_cities') || '|' || jsonb_array_length(data -> 'place_flags') || '|' ||
          jsonb_array_length(data -> 'places_created') || '|' || jsonb_array_length(data -> 'photos') || '|' ||
          jsonb_array_length(data -> 'trips') || '|' || (data #>> '{followers,0,username}')
   from fx where label = 'foto'),
  '1|1|1|1|1|teste_b',
  'traz as cidades marcadas, os avisos, o lugar criado, a foto, a viagem e quem a segue'
);
select is(
  (select data #>> '{private_profile,home_city,name}' from fx where label = 'foto'),
  'Cidade de Casa',
  'traz a cidade de residência, que só ela vê'
);

-- A B exporta só os dados dela, e não vê os arquivos da A
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is(
  (select public.export_my_data() #>> '{profile,username}'),
  'teste_b',
  'a exportação da B é da B'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'visits')),
  1,
  'a B exporta só a própria visita'
);
select is_empty(
  $$ select * from public.my_photo_files() $$,
  'a B não vê os arquivos de foto da A'
);
select throws_ok(
  $$ select public.delete_my_account('teste_a') $$,
  '22023',
  'confirmation_mismatch',
  'a B não exclui a conta da A, nem digitando o @ dela'
);

-- Quem não está logado não chama nada disso
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select public.export_my_data() $$, '42501', null, 'visitante não exporta nada');
select throws_ok($$ select public.delete_my_account('teste_a') $$, '42501', null, 'visitante não exclui conta');
select throws_ok($$ select public.set_consent('emails', true) $$, '42501', null, 'visitante não muda consentimento');

-- Excluir a conta da A
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select throws_ok(
  $$ select public.delete_my_account('outra_pessoa') $$,
  '22023',
  'confirmation_mismatch',
  'sem o próprio @ digitado, a conta não sai'
);
select throws_ok(
  $$ select public.delete_my_account('teste_a') $$,
  '55000',
  'photo_files_exist',
  'com arquivo de foto na pasta, a conta não sai: os arquivos saem antes, pelo Storage'
);

-- O app apaga os arquivos pelo Storage, com a sessão da A
set local storage.allow_delete_query = 'true';
delete from storage.objects where bucket_id = 'photos' and name in (select path from fx union all select thumbnail_path from fx);

select lives_ok(
  $$ select public.delete_my_account('  Teste_A ') $$,
  'com a pasta vazia e o @ digitado, a conta sai'
);

reset role;
select is(
  (select count(*)::int from auth.users where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  0,
  'a conta da A não existe mais'
);
select is(
  (select
     (select count(*) from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') +
     (select count(*) from public.profiles_private where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') +
     (select count(*) from public.consents where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') +
     (select count(*) from public.visits where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') +
     (select count(*) from public.visit_tags where visit_id in ('77777777-0000-4000-8000-00000000000a', '77777777-0000-4000-8000-00000000000b')) +
     (select count(*) from public.trips where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') +
     (select count(*) from public.lists where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') +
     (select count(*) from public.list_items where list_id = '66666666-0000-4000-8000-00000000000a') +
     (select count(*) from public.marked_cities where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') +
     (select count(*) from public.place_flags where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') +
     (select count(*) from public.photos where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') +
     (select count(*) from public.follows where 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' in (follower_id, followee_id)) +
     (select count(*) from private.api_writes where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'))::int,
  0,
  'não sobra nenhuma linha da A: perfil, consentimentos, visitas, ocasiões, viagens, listas, cidades, avisos, fotos, quem segue e o limite de escritas'
);
select is(
  (select count(*)::int from storage.objects where bucket_id = 'photos' and name like 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/%'),
  0,
  'não sobra nenhum arquivo da A'
);
select is(
  (select coalesce(created_by::text, 'sem dono') from public.places where id = '88888888-0000-4000-8000-000000000002'),
  'sem dono',
  'o lugar que a A criou continua na base, sem o nome dela'
);
select is(
  (select (select count(*) from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') ||
          '|' || (select count(*) from public.visits where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') ||
          '|' || (select count(*) from public.consents where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')),
  '1|1|3',
  'a conta da B fica como estava'
);
select is(
  (select prosecdef from pg_catalog.pg_proc where oid = 'public.set_consent(text, boolean)'::regprocedure)::text ||
    '|' || (select prosecdef from pg_catalog.pg_proc where oid = 'public.my_photo_files()'::regprocedure)::text,
  'false|false',
  'mudar consentimento e listar os arquivos rodam com as permissões de quem chama'
);

select * from finish();
rollback;

-- Fotos (seção 7.6, Fatia 7): só a dona envia, vê e tira as fotos das próprias visitas, até 3 por
-- visita. O caminho no Storage vem do banco, e a pasta só aceita arquivo de foto cadastrada.
begin;
select plan(46);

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
  ('88888888-0000-4000-8000-000000000001', 'Lanchonete de Teste', 'SRID=4326;POINT(0.5 0.5)', '99999999-0000-4000-8000-000000000001', true, 'test-snack');

insert into public.visits (id, user_id, place_id, visited_on, rating, visibility) values
  ('77777777-0000-4000-8000-00000000000a', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 1, 4, 'public'),
  ('77777777-0000-4000-8000-00000000000b', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-0000-4000-8000-000000000001', current_date - 2, 3, 'private'),
  ('77777777-0000-4000-8000-00000000000c', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-0000-4000-8000-000000000001', current_date - 1, 5, 'public');

create temporary table fx (label text primary key, id uuid, path text, thumbnail_path text);
grant select, insert on fx to authenticated;
grant select on fx to anon;

-- A pasta no Storage
select is(
  (select public from storage.buckets where id = 'photos'),
  false,
  'a pasta das fotos é privada'
);
select is(
  (select allowed_mime_types from storage.buckets where id = 'photos'),
  array['image/webp'],
  'a pasta só aceita WebP, o formato que o servidor grava'
);
select is(
  (select file_size_limit from storage.buckets where id = 'photos'),
  2097152::bigint,
  'a pasta aceita arquivos de até 2 MB'
);

-- A envia fotos para a própria visita pública
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

with nova as (
  insert into public.photos (visit_id, width, height, alt_text)
  values ('77777777-0000-4000-8000-00000000000a', 1600, 1200, '  Fachada da lanchonete  ')
  returning id, path, thumbnail_path
)
insert into fx select 'foto_1', id, path, thumbnail_path from nova;

select is(
  (select path from fx where label = 'foto_1'),
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/77777777-0000-4000-8000-00000000000a/' || (select id from fx where label = 'foto_1') || '.webp',
  'o banco calcula o caminho: pasta da pessoa, da visita e o id da foto'
);
select is(
  (select thumbnail_path from fx where label = 'foto_1'),
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/77777777-0000-4000-8000-00000000000a/' || (select id from fx where label = 'foto_1') || '-mini.webp',
  'a miniatura fica ao lado, com "-mini"'
);
select is(
  (select alt_text from public.photos where id = (select id from fx where label = 'foto_1')),
  'Fachada da lanchonete',
  'o texto alternativo perde os espaços das pontas'
);
select is(
  (select show_in_gallery from public.photos where id = (select id from fx where label = 'foto_1')),
  true,
  'em visita pública, a foto nasce liberada para a galeria'
);

with nova as (
  insert into public.photos (visit_id, width, height, alt_text, show_in_gallery)
  values ('77777777-0000-4000-8000-00000000000a', 1200, 1600, '   ', false)
  returning id, path, thumbnail_path
)
insert into fx select 'foto_2', id, path, thumbnail_path from nova;

select is(
  (select show_in_gallery from public.photos where id = (select id from fx where label = 'foto_2')),
  false,
  'A pode não liberar a foto para a galeria'
);
select is(
  (select alt_text from public.photos where id = (select id from fx where label = 'foto_2')),
  null,
  'texto alternativo em branco vira vazio'
);
select results_eq(
  $$ select position::int from public.photos where visit_id = '77777777-0000-4000-8000-00000000000a' order by position $$,
  $$ values (1), (2) $$,
  'cada foto ganha a próxima posição'
);

with nova as (
  insert into public.photos (visit_id, width, height, show_in_gallery)
  values ('77777777-0000-4000-8000-00000000000b', 800, 600, true)
  returning id, path, thumbnail_path
)
insert into fx select 'foto_privada', id, path, thumbnail_path from nova;

select is(
  (select show_in_gallery from public.photos where id = (select id from fx where label = 'foto_privada')),
  false,
  'em visita "só eu", a foto nunca fica liberada para a galeria'
);

select throws_ok(
  $$ insert into public.photos (visit_id, width, height, alt_text) values ('77777777-0000-4000-8000-00000000000a', 10, 10, repeat('a', 251)) $$,
  '23514', null,
  'texto alternativo tem no máximo 250 letras'
);
select throws_ok(
  $$ insert into public.photos (visit_id, width, height) values ('77777777-0000-4000-8000-00000000000a', 5000, 10) $$,
  '23514', null,
  'foto maior que 4096 px não entra: o servidor reduz antes'
);

with nova as (
  insert into public.photos (visit_id, width, height)
  values ('77777777-0000-4000-8000-00000000000a', 1600, 900)
  returning id, path, thumbnail_path
)
insert into fx select 'foto_3', id, path, thumbnail_path from nova;

select throws_ok(
  $$ insert into public.photos (visit_id, width, height) values ('77777777-0000-4000-8000-00000000000a', 1600, 900) $$,
  'P0001', 'too_many_photos',
  'a quarta foto da mesma visita não entra'
);
select throws_ok(
  $$ insert into public.photos (visit_id, width, height) values ('77777777-0000-4000-8000-00000000000c', 1600, 900) $$,
  '42501', null,
  'A não põe foto na visita de B'
);
select throws_ok(
  $$ insert into public.photos (user_id, visit_id, width, height) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '77777777-0000-4000-8000-00000000000c', 10, 10) $$,
  '42501', null,
  'A não escolhe de quem é a foto: user_id não pode ser enviado'
);
select throws_ok(
  $$ insert into public.photos (visit_id, width, height, path) values ('77777777-0000-4000-8000-00000000000b', 10, 10, 'outra/pasta.webp') $$,
  '428C9', null,
  'A não escolhe o caminho do arquivo: o banco calcula'
);
select throws_ok(
  $$ insert into public.photos (visit_id, width, height, position) values ('77777777-0000-4000-8000-00000000000b', 10, 10, 1) $$,
  '42501', null,
  'A não escolhe a posição da foto'
);
select throws_ok(
  $$ update public.photos set alt_text = 'Outro texto' $$,
  '42501', null,
  'a foto não muda depois de enviada'
);
select throws_ok(
  $$ select created_at from public.photos $$,
  '42501', null,
  'a data de envio não sai pela API: revelaria a hora do registro'
);
select is(
  (select count(*)::int from public.photos),
  4,
  'A vê as próprias fotos'
);

-- O arquivo no Storage
select lives_ok(
  format(
    $$ insert into storage.objects (bucket_id, name, owner_id) values ('photos', %L, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
    (select path from fx where label = 'foto_1')
  ),
  'A guarda o arquivo de uma foto cadastrada'
);
select lives_ok(
  format(
    $$ insert into storage.objects (bucket_id, name, owner_id) values ('photos', %L, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
    (select thumbnail_path from fx where label = 'foto_1')
  ),
  'e a miniatura dela'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id) values ('photos', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/77777777-0000-4000-8000-00000000000a/qualquer.webp', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
  '42501', null,
  'arquivo sem foto cadastrada não entra, nem na própria pasta'
);
select is_empty(
  format(
    $$ update storage.objects set name = name || '-trocado' where name = %L returning name $$,
    (select path from fx where label = 'foto_1')
  ),
  'o arquivo enviado não é trocado nem renomeado'
);
select is(
  (select count(*)::int from storage.objects where bucket_id = 'photos'),
  2,
  'A vê os próprios arquivos'
);

-- B não vê nem mexe em nada de A
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';

with nova as (
  insert into public.photos (visit_id, width, height)
  values ('77777777-0000-4000-8000-00000000000c', 1600, 1200)
  returning id, path, thumbnail_path
)
insert into fx select 'foto_b', id, path, thumbnail_path from nova;

select is(
  (select count(*)::int from public.photos),
  1,
  'B vê só a própria foto, nenhuma das de A'
);
select is_empty(
  $$ select id from public.photos where visit_id = '77777777-0000-4000-8000-00000000000a' $$,
  'B não vê as fotos da visita pública de A: o perfil e o feed chegam nas Fatias 8 e 9'
);
select is_empty(
  $$ select name from storage.objects where bucket_id = 'photos' $$,
  'B não vê os arquivos de A'
);
select throws_ok(
  format(
    $$ insert into storage.objects (bucket_id, name, owner_id) values ('photos', %L, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') $$,
    (select path from fx where label = 'foto_2')
  ),
  '42501', null,
  'B não guarda arquivo no caminho de uma foto de A'
);
select throws_ok(
  format(
    $$ insert into storage.objects (bucket_id, name, owner_id) values ('photos', %L, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') $$,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/' || (select path from fx where label = 'foto_b')
  ),
  '42501', null,
  'B não guarda arquivo na pasta de A, nem com o caminho de uma foto dele'
);
select is_empty(
  format(
    $$ delete from public.photos where id = %L returning id $$,
    (select id from fx where label = 'foto_1')
  ),
  'B não tira foto de A'
);

set local storage.allow_delete_query = 'true';
select is_empty(
  format(
    $$ delete from storage.objects where name = %L returning name $$,
    (select path from fx where label = 'foto_1')
  ),
  'B não apaga arquivo de A'
);

-- Visitante (sem login) não vê nada
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select throws_ok(
  $$ select id from public.photos $$,
  '42501', null,
  'visitante não lê fotos'
);
select is_empty(
  $$ select name from storage.objects where bucket_id = 'photos' $$,
  'visitante não vê os arquivos'
);
select throws_ok(
  format(
    $$ insert into storage.objects (bucket_id, name) values ('photos', %L) $$,
    (select path from fx where label = 'foto_2')
  ),
  '42501', null,
  'visitante não guarda arquivo'
);

-- A tira uma foto
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

select throws_ok(
  format(
    $$ delete from public.photos where id = %L $$,
    (select id from fx where label = 'foto_1')
  ),
  'P0001', 'photo_files_exist',
  'a foto não sai do cadastro enquanto os arquivos dela estão no Storage'
);
select isnt_empty(
  format(
    $$ delete from storage.objects where name in (%L, %L) returning name $$,
    (select path from fx where label = 'foto_1'),
    (select thumbnail_path from fx where label = 'foto_1')
  ),
  'A apaga os arquivos da própria foto'
);
select isnt_empty(
  format(
    $$ delete from public.photos where id = %L returning id $$,
    (select id from fx where label = 'foto_1')
  ),
  'e depois tira a foto do cadastro'
);
select is_empty(
  $$ select name from storage.objects where bucket_id = 'photos' $$,
  'sem a foto, a pasta de A fica vazia'
);
select lives_ok(
  $$ insert into public.photos (visit_id, width, height) values ('77777777-0000-4000-8000-00000000000a', 1600, 900) $$,
  'com uma foto a menos, A envia outra'
);
select results_eq(
  $$ select position::int from public.photos where visit_id = '77777777-0000-4000-8000-00000000000a' order by position $$,
  $$ values (2), (3), (4) $$,
  'a foto nova vai para o fim'
);

-- Sem cadastro na foto antiga: o arquivo de uma foto tirada não volta.
select throws_ok(
  format(
    $$ insert into storage.objects (bucket_id, name, owner_id) values ('photos', %L, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
    (select path from fx where label = 'foto_1')
  ),
  '42501', null,
  'o arquivo de uma foto tirada não volta'
);

-- A visita sai, as fotos vão junto, mesmo com os arquivos ainda no Storage: o banco apagando sozinho
-- não passa pela trava da API.
select lives_ok(
  format(
    $$ insert into storage.objects (bucket_id, name, owner_id) values ('photos', %L, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
    (select path from fx where label = 'foto_privada')
  ),
  'A guarda o arquivo da foto da visita "só eu"'
);
reset role;
delete from public.visits where id = '77777777-0000-4000-8000-00000000000b';
select is(
  (select count(*)::int from public.photos where visit_id = '77777777-0000-4000-8000-00000000000b'),
  0,
  'quando a visita sai, as fotos dela saem junto'
);

-- O gatilho roda com as permissões de quem envia
select is_empty(
  $$ select proname from pg_catalog.pg_proc where proname in ('prepare_photo', 'keep_photo_with_files', 'can_upload_photo_file', 'photo_lock_key') and prosecdef $$,
  'as funções das fotos não têm as permissões do dono'
);

select * from finish();
rollback;

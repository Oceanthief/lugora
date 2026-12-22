begin;
select plan(10);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.com');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select isnt_empty($$ select key from public.app_parameters where key = 'privacy_policy_version' $$, 'visitante lê os parâmetros');

reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

select isnt_empty($$ select key from public.app_parameters where key = 'privacy_policy_version' $$, 'usuário lê os parâmetros');
select throws_ok(
  $$ insert into public.app_parameters (key, value, description) values ('x', '1', 'x') $$,
  '42501', null, 'usuário não cria parâmetro'
);
select is_empty($$ update public.app_parameters set value = '"x"' where key = 'privacy_policy_version' returning key $$, 'usuário não altera parâmetro');
select is_empty($$ delete from public.app_parameters where key = 'privacy_policy_version' returning key $$, 'usuário não apaga parâmetro');

reset role;

select isnt(
  (select value #>> '{}' from public.app_parameters where key = 'privacy_policy_version'),
  'x',
  'o parâmetro continua igual depois das tentativas'
);

-- Faixas de cor do mapa (seção 7.4): onde começa cada nível, em lugares distintos.
select is(
  (select value from public.app_parameters where key = 'map_city_levels'),
  '[1, 2, 6, 16]'::jsonb,
  'faixas das cidades: 1, 2 a 5, 6 a 15, 16 ou mais'
);
select is(
  (select value from public.app_parameters where key = 'map_country_levels'),
  '[1, 2, 11, 31]'::jsonb,
  'faixas dos países: 1, 2 a 10, 11 a 30, 31 ou mais'
);

-- Fotos (seção 7.6).
select is(
  (select value from public.app_parameters where key = 'photo_max_per_visit'),
  '3'::jsonb,
  'até 3 fotos por visita'
);
select is(
  (select value from public.app_parameters where key = 'photo_max_upload_mb'),
  '10'::jsonb,
  'até 10 MB por foto escolhida no aparelho'
);

select * from finish();
rollback;

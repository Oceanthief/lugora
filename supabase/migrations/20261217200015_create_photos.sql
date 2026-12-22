-- Fatia 7, Entrega 1: fotos nas visitas (seção 7.6). O navegador lê a data e o GPS só para sugerir
-- (ADR 0017); o servidor do app recodifica cada foto em WebP, sem nenhum metadado, gera a miniatura e
-- salva as duas com a sessão da própria pessoa, sem a chave service_role. Aqui ficam a tabela, a
-- pasta no Storage e as regras de cada uma.

-- 1. Limites (seção 7.6).
insert into public.app_parameters (key, value, description) values
  (
    'photo_max_per_visit',
    '3',
    'Fotos: quantas fotos cada visita pode ter (seção 7.6).'
  ),
  (
    'photo_max_upload_mb',
    '10',
    'Fotos: tamanho máximo, em MB, de cada foto escolhida no aparelho, antes de o app reduzi-la (seção 7.6).'
  );

-- 2. As fotos. Os arquivos ficam no Storage; aqui, onde estão e o que a tela precisa.
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visits (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- Onde ficam os arquivos: "<pessoa>/<visita>/<foto>.webp" e a miniatura, "-mini.webp". O banco
  -- calcula a partir dos ids; ninguém escolhe nem muda.
  path text generated always as (user_id::text || '/' || visit_id::text || '/' || id::text || '.webp') stored not null unique,
  thumbnail_path text generated always as (user_id::text || '/' || visit_id::text || '/' || id::text || '-mini.webp') stored not null unique,
  width integer not null check (width between 1 and 4096),
  height integer not null check (height between 1 and 4096),
  -- A ordem das fotos na visita. O gatilho abaixo troca o 1 pelo próximo número livre.
  position smallint not null default 1,
  -- Texto alternativo, para quem usa leitor de tela (seção 13). Opcional.
  alt_text text check (char_length(btrim(alt_text)) between 1 and 250),
  -- Consentimento por foto para a galeria do lugar (seção 7.7, Fase 2). Só vale em visita pública:
  -- nas outras, o gatilho desliga.
  show_in_gallery boolean not null default true,
  created_at timestamptz not null default now(),
  unique (visit_id, position)
);

create index photos_user_id_idx on public.photos (user_id);

-- 3. Antes de cada foto: confere a visita e o limite, põe a posição e acerta o consentimento da
-- galeria. Roda com as permissões de quem envia. Trava a visita enquanto conta, para dois envios ao
-- mesmo tempo não passarem do limite.
create function private.prepare_photo()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_owner uuid;
  v_visibility text;
begin
  select visit.user_id, visit.visibility into v_owner, v_visibility
  from public.visits as visit
  where visit.id = new.visit_id
  for update;

  -- A visita de outra pessoa nem aparece aqui: a regra de update de visits só alcança as próprias.
  if v_owner is distinct from new.user_id then
    raise exception 'photo_visit_not_found' using errcode = '42501';
  end if;

  if (select count(*) from public.photos as photo where photo.visit_id = new.visit_id)
    >= (
      select (parameter.value #>> '{}')::int
      from public.app_parameters as parameter
      where parameter.key = 'photo_max_per_visit'
    )
  then
    raise exception 'too_many_photos';
  end if;

  new.position := coalesce(
    (select max(photo.position) from public.photos as photo where photo.visit_id = new.visit_id),
    0
  ) + 1;
  new.show_in_gallery := new.show_in_gallery and v_visibility = 'public';
  new.alt_text := nullif(btrim(new.alt_text), '');
  return new;
end;
$$;

create trigger photos_prepare
  before insert on public.photos
  for each row execute function private.prepare_photo();

alter table public.photos enable row level security;

-- Por enquanto, só a dona vê as próprias fotos. Quando o perfil e o feed chegarem (Fatias 8 e 9),
-- quem pode ver a visita passa a ver a foto.
create policy photos_select_own on public.photos
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Só na própria visita.
create policy photos_insert_own on public.photos
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.visits as visit
      where visit.id = visit_id
        and visit.user_id = (select auth.uid())
    )
  );

-- Sem política de update: a foto não muda depois de enviada. Errou? Tira e envia de novo.

create policy photos_delete_own on public.photos
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Pela API, a foto só sai do cadastro depois que os arquivos dela saem do Storage. Sem isso, daria
-- para cadastrar, subir, tirar só o cadastro e repetir: os arquivos ficariam, e o limite de fotos
-- por visita não valeria para o espaço ocupado. O banco apagando sozinho (uma visita ou uma conta
-- que sai) não passa por aqui. Roda com as permissões de quem tira: só enxerga os próprios arquivos.
--
-- Um envio e uma exclusão ao mesmo tempo não se enxergam, porque nenhum dos dois terminou. Por isso,
-- os dois pegam a mesma trava da foto (advisory lock, que dura até o fim da transação): quem chega
-- depois espera o outro terminar e só então confere.
create function private.photo_lock_key(p_photo_id text)
returns bigint
language sql
immutable
set search_path = ''
as $$
  select pg_catalog.hashtextextended('photos:' || p_photo_id, 0);
$$;

create function private.keep_photo_with_files()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(private.photo_lock_key(old.id::text));
  if current_user = 'authenticated'
    and exists (
      select 1 from storage.objects as object
      where object.bucket_id = 'photos'
        and object.name in (old.path, old.thumbnail_path)
    )
  then
    raise exception 'photo_files_exist';
  end if;
  return old;
end;
$$;

create trigger photos_keep_with_files
  before delete on public.photos
  for each row execute function private.keep_photo_with_files();

revoke all on table public.photos from anon, authenticated;
-- user_id vem do padrão (auth.uid()); o caminho, a ordem e a data, do banco. A data de envio não sai
-- pela API: revelaria a hora do registro, como em visits.
grant select (id, visit_id, path, thumbnail_path, width, height, position, alt_text, show_in_gallery)
  on table public.photos to authenticated;
grant insert (visit_id, width, height, alt_text, show_in_gallery) on table public.photos to authenticated;
grant delete on table public.photos to authenticated;

-- 4. A pasta das fotos no Storage. Privada: cada arquivo só abre com a sessão de quem pode vê-lo, ou
-- por um link temporário criado pelo servidor do app. Só aceita WebP de até 2 MB, que é o que o
-- servidor grava.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 2097152, array['image/webp']);

-- Cada pessoa só mexe na própria pasta (a primeira parte do caminho é o id dela).
create policy photos_objects_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Só entra arquivo que tem uma foto cadastrada antes, com o mesmo caminho: assim, o limite de fotos
-- por visita também vale para os arquivos, e ninguém enche a pasta por fora do app. A conferência pega
-- a trava da foto antes (a mesma da exclusão, acima) e só então procura o cadastro.
create function private.can_upload_photo_file(p_name text)
returns boolean
language plpgsql
volatile
set search_path = ''
as $$
begin
  -- "<pessoa>/<visita>/<foto>.webp" ou "<foto>-mini.webp": o id da foto são os 36 primeiros caracteres
  -- do nome. Trava compartilhada: a foto e a miniatura sobem juntas sem esperar uma pela outra.
  perform pg_catalog.pg_advisory_xact_lock_shared(private.photo_lock_key(left(split_part(p_name, '/', 3), 36)));
  return exists (
    select 1 from public.photos as photo
    where p_name in (photo.path, photo.thumbnail_path)
  );
end;
$$;

create policy photos_objects_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.can_upload_photo_file(name)
  );

-- Sem política de update: um arquivo enviado não é trocado por outro.

create policy photos_objects_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Fatia 10, Entrega 2: a atualização incremental da base (seção 10) precisa de dois ajustes.

-- 1. Aviso do pipeline. Quando um lugar some da base do Overture (changelog "removed") e não é
--    reencontrado pelo nome e pela distância, conta como um aviso "fechou de vez" (D2), sem pessoa.
--    Ele entra na mesma conta dos avisos das pessoas (flag_place conta os pendentes por lugar), e
--    ninguém o vê pela API: as políticas de place_flags exigem user_id = auth.uid().
alter table public.place_flags drop constraint place_flags_pkey;
alter table public.place_flags
  alter column user_id drop not null,
  add column source text not null default 'user' check (source in ('user', 'import')),
  add constraint place_flags_import_has_no_user check ((user_id is null) = (source = 'import')),
  add constraint place_flags_import_only_closed check (source = 'user' or kind = 'closed_permanently');
comment on column public.place_flags.source is '"user": uma pessoa avisou (flag_place). "import": o lugar sumiu da base do Overture (atualizar_lugares.py).';
-- Um aviso por pessoa, lugar e tipo (o "on conflict" de flag_place usa este índice) e um só do
-- pipeline por lugar e tipo.
create unique index place_flags_user_kind_idx on public.place_flags (place_id, user_id, kind);
create unique index place_flags_import_kind_idx on public.place_flags (place_id, kind) where source = 'import';

-- O aviso do pipeline não é evento de pessoa (seção 12).
create or replace function private.record_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_name text;
  v_properties jsonb := '{}'::jsonb;
begin
  if tg_table_name = 'profiles' then
    v_user := new.id;
    v_name := 'signup_completed';
  elsif tg_table_name = 'visits' then
    v_user := new.user_id;
    v_name := 'visit_created';
    v_properties := jsonb_build_object('visibility', new.visibility, 'is_resident', new.is_resident);
  elsif tg_table_name = 'photos' then
    v_user := new.user_id;
    v_name := 'photo_added';
    -- "Visita completa" (seção 12): hoje, a primeira foto; o comentário entra quando existir.
    if not exists (select 1 from public.photos as photo where photo.visit_id = new.visit_id and photo.id <> new.id) then
      insert into public.events (user_id, name) values (private.event_user(v_user), 'visit_completed');
    end if;
  elsif tg_table_name = 'marked_cities' then
    v_user := new.user_id;
    v_name := 'city_marked';
  elsif tg_table_name = 'places' then
    if tg_op = 'INSERT' then
      if new.created_by is null then return new; end if;
      v_user := new.created_by;
      v_name := 'place_created';
    elsif old.status = 'pending' and new.status = 'active' then
      v_name := 'place_verified';   -- do sistema: sem pessoa
    elsif old.status <> 'merged' and new.status = 'merged' then
      v_name := 'place_merged';     -- do pipeline: sem pessoa
    else
      return new;
    end if;
  elsif tg_table_name = 'place_flags' then
    if new.user_id is null then return new; end if;   -- aviso do pipeline: não é evento de pessoa
    v_user := new.user_id;
    v_name := case when new.kind = 'wrong_category' then 'category_corrected' else 'place_flagged' end;
    v_properties := jsonb_build_object('kind', new.kind);
  elsif tg_table_name = 'list_items' then
    select list.user_id into v_user from public.lists as list where list.id = new.list_id;
    v_name := 'want_to_go_added';
  elsif tg_table_name = 'follows' then
    v_user := new.follower_id;
    v_name := 'user_followed';
    v_properties := jsonb_build_object('status', new.status);
  elsif tg_table_name = 'content_reports' then
    if new.target_type <> 'photo' then return new; end if;
    v_user := new.reporter_id;
    v_name := 'photo_reported';
  else
    return new;
  end if;

  insert into public.events (user_id, name, properties)
  values (private.event_user(v_user), v_name, v_properties);
  return new;
end;
$$;

-- 2. A auditoria da importação guarda de onde vieram as mudanças, a release anterior e quantos
--    lugares criados por pessoas ganharam o GERS de um lugar novo da base (D6).
alter table public.overture_imports
  add column previous_release text,
  add column source text not null default 'snapshot' check (source in ('snapshot', 'changelog')),
  add column attached integer not null default 0;
comment on column public.overture_imports.source is '"snapshot": comparou o snapshot inteiro com o banco. "changelog": leu só o que mudou entre a release anterior e esta.';
comment on column public.overture_imports.attached is 'Lugares criados por pessoas que ganharam o GERS de um lugar novo da base (D6).';

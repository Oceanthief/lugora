-- Fatia 8, Entrega 1: configurações e os direitos do titular (seção 9.1). Mudar o nome, a
-- visibilidade padrão, "mostrar minha cidade" e os consentimentos; exportar os dados; excluir a
-- conta, com as fotos. Decisões técnicas no ADR 0018.

-- 1. O que a pessoa muda no próprio perfil. O nome de usuário e a cidade de residência não mudam
--    depois do cadastro (decisão do Victor, 15/12/2026): a API deixava mudar os dois.
revoke update on table public.profiles from authenticated;
grant update (name) on table public.profiles to authenticated;

revoke update on table public.profiles_private from authenticated;
grant update (default_visibility, show_home_city) on table public.profiles_private to authenticated;

-- 2. Dar ou retirar um consentimento opcional, sempre na versão atual da política. A linha da
--    versão atual passa a ser a mais recente da finalidade, que é a que a busca e o "Perto de você"
--    conferem. Roda com as permissões de quem chama: as políticas de consents continuam valendo, e
--    só a coluna granted muda numa linha que já existe.
create function public.set_consent(p_purpose text, p_granted boolean)
returns void
language plpgsql
volatile
security invoker
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  -- O essencial é o aceite da política: deixar de aceitar é excluir a conta.
  if p_purpose is null or p_purpose not in ('precise_location', 'emails', 'analytics') then
    raise exception 'invalid_purpose' using errcode = '22023';
  end if;
  if p_granted is null then
    raise exception 'invalid_granted' using errcode = '22023';
  end if;

  insert into public.consents (user_id, purpose, policy_version, granted)
  values (
    (select auth.uid()),
    p_purpose,
    (select parameter.value #>> '{}' from public.app_parameters as parameter where parameter.key = 'privacy_policy_version'),
    p_granted
  )
  on conflict (user_id, purpose, policy_version) do update set granted = excluded.granted;
end;
$$;

revoke execute on function public.set_consent(text, boolean) from public, anon;
grant execute on function public.set_consent(text, boolean) to authenticated;

-- 3. Todos os arquivos de foto da própria pessoa, inclusive algum que tenha ficado sem cadastro
--    (risco do ADR 0017). Roda com as permissões de quem chama: a política do Storage só deixa
--    ver a própria pasta. O app usa a lista para apagar os arquivos antes de excluir a conta.
create function public.my_photo_files()
returns setof text
language sql
stable
security invoker
set search_path = ''
as $$
  select object.name
  from storage.objects as object
  where object.bucket_id = 'photos'
    and (storage.foldername(object.name))[1] = (select auth.uid())::text
  order by object.name;
$$;

revoke execute on function public.my_photo_files() from public, anon;
grant execute on function public.my_photo_files() to authenticated;

-- 4. Exportar meus dados (seção 9.1): tudo o que é da pessoa, num JSON só. Roda com as permissões
--    do dono porque a API esconde, de todo mundo, colunas que também são da própria pessoa: a hora
--    do registro, a viagem, se a visita foi na cidade onde ela mora, o e-mail. É segura porque não
--    recebe parâmetro e só lê o que é de auth.uid(). Os links das fotos o app acrescenta, com a
--    sessão da pessoa.
create function public.export_my_data()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select (select auth.uid()) as id
  )
  select case when (select me.id from me) is null then null else jsonb_build_object(
    'exported_at', now(),

    'account', (
      select jsonb_build_object('email', account.email, 'created_at', account.created_at)
      from auth.users as account
      where account.id = (select me.id from me)
    ),

    'profile', (
      select jsonb_build_object('name', profile.name, 'username', profile.username, 'created_at', profile.created_at)
      from public.profiles as profile
      where profile.id = (select me.id from me)
    ),

    'private_profile', (
      select jsonb_build_object(
        'home_city', jsonb_build_object('name', city.name, 'state', city.state, 'country', country.iso_code),
        'age_confirmed_at', private.age_confirmed_at,
        'default_visibility', private.default_visibility,
        'show_home_city', private.show_home_city
      )
      from public.profiles_private as private
      join public.cities as city on city.id = private.home_city_id
      join public.countries as country on country.id = city.country_id
      where private.user_id = (select me.id from me)
    ),

    'consents', coalesce((
      select jsonb_agg(jsonb_build_object(
        'purpose', consent.purpose,
        'policy_version', consent.policy_version,
        'granted', consent.granted,
        'created_at', consent.created_at,
        'updated_at', consent.updated_at
      ) order by consent.created_at, consent.purpose)
      from public.consents as consent
      where consent.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'visits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', visit.id,
        'place', jsonb_build_object('id', place.id, 'name', place.name, 'city', city.name, 'country', country.iso_code),
        'visited_on', visit.visited_on,
        'rating', visit.rating,
        'visibility', visit.visibility,
        'publish_at', visit.publish_at,
        'is_resident', visit.is_resident,
        'trip_id', visit.trip_id,
        'created_at', visit.created_at,
        'occasions', coalesce((
          select jsonb_agg(visit_tag.tag_id order by visit_tag.tag_id)
          from public.visit_tags as visit_tag
          where visit_tag.visit_id = visit.id
        ), '[]'::jsonb)
      ) order by visit.visited_on, visit.created_at)
      from public.visits as visit
      join public.places as place on place.id = visit.place_id
      left join public.cities as city on city.id = place.city_id
      left join public.countries as country on country.id = city.country_id
      where visit.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'trips', coalesce((
      select jsonb_agg(jsonb_build_object('id', trip.id, 'created_at', trip.created_at, 'closes_at', trip.closes_at)
        order by trip.created_at)
      from public.trips as trip
      where trip.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'lists', coalesce((
      select jsonb_agg(jsonb_build_object(
        'kind', list.kind,
        'created_at', list.created_at,
        'items', coalesce((
          select jsonb_agg(jsonb_build_object(
            'place', jsonb_build_object('id', place.id, 'name', place.name),
            'source_url', item.source_url,
            'created_at', item.created_at
          ) order by item.created_at)
          from public.list_items as item
          join public.places as place on place.id = item.place_id
          where item.list_id = list.id
        ), '[]'::jsonb)
      ) order by list.created_at)
      from public.lists as list
      where list.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'marked_cities', coalesce((
      select jsonb_agg(jsonb_build_object(
        'city', jsonb_build_object('name', city.name, 'state', city.state, 'country', country.iso_code),
        'visited_year', marked.visited_year,
        'created_at', marked.created_at
      ) order by marked.created_at)
      from public.marked_cities as marked
      join public.cities as city on city.id = marked.city_id
      join public.countries as country on country.id = city.country_id
      where marked.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'place_flags', coalesce((
      select jsonb_agg(jsonb_build_object(
        'place', jsonb_build_object('id', place.id, 'name', place.name),
        'kind', flag.kind,
        'suggested_category', flag.suggested_category,
        'status', flag.status,
        'created_at', flag.created_at,
        'resolved_at', flag.resolved_at
      ) order by flag.created_at)
      from public.place_flags as flag
      join public.places as place on place.id = flag.place_id
      where flag.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'places_created', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', place.id,
        'name', place.name,
        'category', coalesce(place.category_override, place.category),
        'latitude', extensions.ST_Y(place.location::extensions.geometry),
        'longitude', extensions.ST_X(place.location::extensions.geometry),
        'status', place.status,
        'created_at', place.created_at
      ) order by place.created_at)
      from public.places as place
      where place.created_by = (select me.id from me)
    ), '[]'::jsonb),

    'photos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', photo.id,
        'visit_id', photo.visit_id,
        'path', photo.path,
        'thumbnail_path', photo.thumbnail_path,
        'width', photo.width,
        'height', photo.height,
        'position', photo.position,
        'alt_text', photo.alt_text,
        'show_in_gallery', photo.show_in_gallery,
        'created_at', photo.created_at
      ) order by photo.created_at, photo.position)
      from public.photos as photo
      where photo.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'following', coalesce((
      select jsonb_agg(jsonb_build_object('username', profile.username, 'status', follow.status, 'created_at', follow.created_at)
        order by follow.created_at)
      from public.follows as follow
      join public.profiles as profile on profile.id = follow.followee_id
      where follow.follower_id = (select me.id from me)
    ), '[]'::jsonb),

    'followers', coalesce((
      select jsonb_agg(jsonb_build_object('username', profile.username, 'status', follow.status, 'created_at', follow.created_at)
        order by follow.created_at)
      from public.follows as follow
      join public.profiles as profile on profile.id = follow.follower_id
      where follow.followee_id = (select me.id from me)
    ), '[]'::jsonb)
  ) end;
$$;

revoke execute on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

-- 5. Excluir a conta (seção 9.1). Apagar a pessoa em auth.users leva junto, em cascata, tudo o
--    que é dela: perfil, consentimentos, visitas, viagens, listas, cidades marcadas, avisos, fotos
--    e quem segue quem. Os lugares que ela criou ficam na base, sem o nome dela (created_by vira
--    nulo). Roda com as permissões do dono porque a API não apaga contas e a chave service_role
--    não existe no app. É segura porque só apaga a conta de auth.uid(), e só com o nome de usuário
--    digitado.
--
--    Os arquivos de foto saem antes, pela API do Storage: apagar só a linha deles deixaria o
--    arquivo para trás. Por isso a função recusa enquanto houver arquivo na pasta da pessoa.
create function public.delete_my_account(p_username text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.profiles as profile
    where profile.id = v_user_id and profile.username = lower(btrim(coalesce(p_username, '')))
  ) then
    raise exception 'confirmation_mismatch' using errcode = '22023';
  end if;

  if exists (
    select 1 from storage.objects as object
    where object.bucket_id = 'photos'
      and (storage.foldername(object.name))[1] = v_user_id::text
  ) then
    raise exception 'photo_files_exist' using errcode = '55000';
  end if;

  -- A janela do limite de escritas não tem chave estrangeira: sai à mão.
  delete from private.api_writes where user_id = v_user_id;
  delete from auth.users where id = v_user_id;
end;
$$;

revoke execute on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;

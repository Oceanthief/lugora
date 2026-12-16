-- Fatia 5, Entrega 1: criar um lugar que não existe na base (D4 e D6 da seção 7.2).
-- Qualquer pessoa cria, junto com a primeira visita. O lugar nasce verificado se ela estiver nele;
-- se não, fica "não verificado" até uma segunda pessoa registrar visita. O lugar e a confirmação só
-- aparecem para os outros junto com as visitas (seção 7.5), para não dizerem antes quem estava onde.

-- 1. Parâmetros.
insert into public.app_parameters (key, value, description) values
  (
    'place_create_daily_limit',
    '5',
    'Criar lugar: quantos lugares cada pessoa pode criar em 24 horas (D6).'
  ),
  (
    'place_duplicate_radius_meters',
    '150',
    'Criar lugar: até que distância do ponto marcado o app procura lugares parecidos para perguntar "Você quis dizer…?" (D4).'
  ),
  (
    'place_duplicate_similarity',
    '0.4',
    'Criar lugar: semelhança mínima entre os nomes para perguntar "Você quis dizer…?". Medida com a base de JF (ADR 0014).'
  ),
  (
    'place_same_name_radius_meters',
    '50',
    'Criar lugar: nome igual até esta distância é o mesmo lugar, e o banco recusa (D4).'
  ),
  (
    'place_verify_radius_meters',
    '100',
    'Criar lugar: a pessoa a até esta distância do ponto marcado verifica o lugar na hora (D6).'
  ),
  (
    'trusted_user_min_places',
    '10',
    'Usuário de confiança: quantos lugares criados e verificados a pessoa precisa ter (D6).'
  );

-- 2. Categorias que a pessoa pode escolher e que não têm um tipo próprio na base do Overture. A
-- chave começa com "lugora:", então a importação nunca a encontra.
insert into public.category_map (overture_category, category, category_group, is_visitable, is_sensitive) values
  ('lugora:ice_cream', 'ice_cream', 'food_and_drink', true, false),
  ('lugora:pizzeria', 'pizzeria', 'food_and_drink', true, false),
  ('lugora:burger', 'burger', 'food_and_drink', true, false),
  ('lugora:brewery', 'brewery', 'food_and_drink', true, false),
  ('lugora:dessert_shop', 'dessert_shop', 'food_and_drink', true, false);

-- 3. Quem criou, como foi verificado e quando aparece para os outros. Lugar não verificado é o de
-- status "pending". Se a pessoa apaga a conta, o lugar fica, sem dizer quem o criou.
alter table public.places
  add column created_by uuid references public.profiles (id) on delete set null,
  add column verified_by text check (verified_by in ('gps', 'trusted_user', 'import')),
  -- A hora em que a primeira visita ao lugar pode aparecer. Os lugares da base sempre apareceram.
  add column visible_at timestamptz not null default '-infinity',
  add constraint places_created_by_only_user check (created_by is null or origin = 'user'),
  add constraint places_pending_not_verified check (status <> 'pending' or verified_by is null);

create index places_created_by_idx on public.places (created_by) where created_by is not null;

-- A segunda pessoa confirma o lugar não verificado (D6). Fica numa tabela à parte porque a
-- confirmação só vale a partir de uma hora, e essa hora não pode sair pela API: a linha aparece
-- quando a hora passa, sem nada precisar rodar (como o fim da viagem, no ADR 0011).
create table public.place_confirmations (
  place_id uuid primary key references public.places (id) on delete cascade,
  effective_at timestamptz not null
);

alter table public.place_confirmations enable row level security;

create policy place_confirmations_select_effective on public.place_confirmations
  for select to authenticated
  using (effective_at <= now());

-- Sem insert, update e delete: só o gatilho do item 6 escreve aqui.
revoke all on table public.place_confirmations from anon, authenticated;
grant select (place_id) on table public.place_confirmations to authenticated;

-- 4. Quem vê. Os lugares não verificados passam a aparecer para quem está logado, com o selo na
-- tela (D6). Os mesclados continuam de fora. O lugar que ainda não apareceu só é visto por quem já
-- registrou visita nele.
drop policy places_select_authenticated on public.places;
create policy places_select_authenticated on public.places
  for select to authenticated
  using (
    status in ('active', 'pending', 'closed')
    and (
      visible_at <= now()
      or exists (
        select 1 from public.visits as visit
        where visit.place_id = places.id
          and visit.user_id = (select auth.uid())
      )
    )
  );

-- O RLS escolhe as linhas; as permissões abaixo escolhem as colunas. Ninguém lê pela API quem criou
-- o lugar, como foi verificado, quando ele aparece, nem a hora da criação ou da mudança: juntas, elas
-- diriam quem estava em que lugar e quando (seção 7.5). Continua sem escrita pela API.
revoke all on table public.places from anon, authenticated;
grant select (
  id, name, other_names, search_name, location, address, postal_code, city_id, overture_category,
  category, category_override, is_visitable, is_sensitive, status, merged_into_id, confidence,
  sources, gers_id, merged_gers_ids
) on table public.places to authenticated;

-- 5. A visita aceita também um lugar não verificado. Só a lista de status muda nesta função.
create or replace function private.prepare_visit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_home_city_id uuid;
  v_default_visibility text;
  v_place_city_id uuid;
  v_place_category text;
  v_place_is_sensitive boolean;
  v_trip_id uuid;
  v_closes_at timestamptz;
begin
  -- Pela API, só para si mesma. Sem sessão (seed e testes, como postgres), vale o user_id dado.
  if (select auth.uid()) is not null and new.user_id is distinct from (select auth.uid()) then
    raise exception 'not_your_visit';
  end if;

  -- O banco não sabe o fuso de quem registra: aceita até o "hoje" do fuso mais adiantado do
  -- mundo (UTC+14). A tela usa a data do aparelho.
  if new.visited_on > (timezone('Pacific/Kiritimati', now()))::date then
    raise exception 'visited_on_in_future';
  end if;

  -- "for update" trava o perfil até o fim do registro: duas visitas fora de casa ao mesmo tempo
  -- não abrem duas viagens.
  select profile.home_city_id, profile.default_visibility
  into v_home_city_id, v_default_visibility
  from public.profiles_private as profile
  where profile.user_id = new.user_id
  for update;

  if not found then
    raise exception 'signup_required';
  end if;

  -- Ativos, não verificados (D6) e fechados (D2).
  select place.city_id, coalesce(place.category_override, place.category), place.is_sensitive
  into v_place_city_id, v_place_category, v_place_is_sensitive
  from public.places as place
  where place.id = new.place_id
    and place.status in ('active', 'pending', 'closed');

  if not found then
    raise exception 'place_not_found';
  end if;

  -- Condomínio aparece na busca pelo nome, mas não é lugar para visitar (D3).
  if v_place_category = 'residential' then
    raise exception 'place_not_visitable';
  end if;

  new.is_resident := v_place_city_id = v_home_city_id;

  -- Lugar sensível nasce "só eu" (D5); a pessoa pode escolher outra visibilidade de propósito.
  new.visibility := coalesce(
    new.visibility,
    case when v_place_is_sensitive then 'private' else v_default_visibility end
  );

  if new.is_resident then
    new.trip_id := null;
    new.publish_at := now() + (
      select (parameter.value #>> '{}')::interval
      from public.app_parameters as parameter
      where parameter.key = 'publish_delay_home'
    );
  else
    v_closes_at := now() + (
      select (parameter.value #>> '{}')::interval
      from public.app_parameters as parameter
      where parameter.key = 'trip_auto_close_after'
    );

    -- Continua a viagem aberta; se não houver, começa outra.
    select trip.id into v_trip_id
    from public.trips as trip
    where trip.user_id = new.user_id
      and trip.closes_at > now()
    order by trip.closes_at desc
    limit 1;

    if v_trip_id is null then
      insert into public.trips (user_id, closes_at)
      values (new.user_id, v_closes_at)
      returning id into v_trip_id;
    else
      -- Adia o encerramento. O gatilho sync_trip_visits leva junto as visitas da viagem que
      -- ainda não apareceram.
      update public.trips
      set closes_at = v_closes_at
      where id = v_trip_id;
    end if;

    new.trip_id := v_trip_id;
    new.publish_at := v_closes_at;
  end if;

  new.created_at := now();
  return new;
end;
$$;

-- 6. O lugar criado pelo app acompanha as visitas dele: aparece para os outros quando a primeira
-- visita puder aparecer, e é confirmado quando puderem aparecer a visita de quem criou e a de uma
-- segunda pessoa (D6). Vale também para a visita "só eu": passado o prazo, ela não diz quem foi.
-- Roda de novo quando a publicação muda: viagem que continua ou acaba, e "Publicar agora".
--
-- Roda com as permissões do dono porque a API não altera lugares nem lê publish_at. É segura porque
-- é de gatilho (não pode ser chamada direto), não recebe nada e só mexe no lugar da visita que
-- acabou de mudar. O que já apareceu, ou já foi confirmado, não volta atrás.
create function private.sync_new_place()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_created_by uuid;
  v_status text;
begin
  -- "for update": duas visitas ao mesmo tempo entram em fila, e a segunda conta com a primeira.
  select place.created_by, place.status
  into v_created_by, v_status
  from public.places as place
  where place.id = new.place_id
    and place.origin = 'user'
  for update;

  if not found then
    return null;
  end if;

  update public.places
  set visible_at = (
    select min(visit.publish_at) from public.visits as visit where visit.place_id = new.place_id
  )
  where id = new.place_id
    and visible_at > now();

  if v_status = 'pending' then
    insert into public.place_confirmations as confirmation (place_id, effective_at)
    -- O mais tarde dos dois: se a segunda pessoa publica antes, o lugar já confirmado diria que mais
    -- alguém esteve lá. Sem a visita de quem criou (conta apagada), greatest ignora o nulo.
    select
      new.place_id,
      greatest(
        min(visit.publish_at) filter (where visit.user_id is distinct from v_created_by),
        min(visit.publish_at) filter (where visit.user_id = v_created_by)
      )
    from public.visits as visit
    where visit.place_id = new.place_id
    having count(*) filter (where visit.user_id is distinct from v_created_by) > 0
    on conflict (place_id) do update
      set effective_at = excluded.effective_at
      where confirmation.effective_at > now();
  end if;

  return null;
end;
$$;

revoke execute on function private.sync_new_place() from public;

create trigger visits_sync_new_place
  after insert or update of publish_at on public.visits
  for each row execute function private.sync_new_place();

-- 7. A busca e o "perto de mim" trazem os lugares não verificados e dizem quais são. O resto das
-- duas funções não muda. Uma coluna nova no resultado obriga a recriá-las, com as permissões.
drop function public.search_places(text, double precision, double precision);

create function public.search_places(
  p_query text,
  p_latitude double precision default null,
  p_longitude double precision default null
)
returns table (
  id uuid,
  name text,
  address text,
  category text,
  is_visitable boolean,
  is_sensitive boolean,
  is_verified boolean,
  distance_meters double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  with search as (
    select
      private.normalize_search_text(
        left(p_query, (select (value #>> '{}')::int from public.app_parameters where key = 'search_max_length'))
      ) as term,
      -- Só com o consentimento de quem busca, e vale a resposta mais recente (seção 9.1).
      -- A posição serve só para este cálculo: a função não grava nada.
      case
        when p_latitude between -90 and 90
          and p_longitude between -180 and 180
          and coalesce((
            select consent.granted
            from public.consents as consent
            where consent.user_id = (select auth.uid())
              and consent.purpose = 'precise_location'
            order by consent.created_at desc
            limit 1
          ), false)
          then extensions.ST_SetSRID(extensions.ST_MakePoint(p_longitude, p_latitude), 4326)::extensions.geography
      end as origin,
      (select (value #>> '{}')::real from public.app_parameters where key = 'place_search_strong_similarity') as strong,
      (select (value #>> '{}')::real from public.app_parameters where key = 'place_search_fuzzy_similarity') as fuzzy
  ),
  -- Primeiro só a nota de cada lugar: os demais campos, e a distância, vêm só de quem passar.
  scored as (
    select place.id, extensions.word_similarity(search.term, place.search_name) as similarity
    from public.places as place
    cross join search
    where place.status in ('active', 'pending')
      and char_length(search.term) >= 2
  ),
  -- "materialized": a maior nota é calculada uma vez só. Sem isso, e sem estatísticas da tabela (logo
  -- depois de uma carga), o banco a recalcula para cada um dos 19 mil lugares, e a busca leva 15 s.
  best as materialized (
    select max(scored.similarity) as similarity from scored
  ),
  -- Se algum nome contém a palavra digitada, só esses aparecem. Sem isso, "poleiro" traria
  -- "Casa do Oleiro". Se nenhum contém, a busca tolera erro de digitação: "poleito" acha o Poleiro.
  matches as (
    select
      place.id,
      place.name,
      place.address,
      coalesce(place.category_override, place.category) as category,
      place.is_visitable,
      place.is_sensitive,
      place.status <> 'pending'
        or exists (select 1 from public.place_confirmations as confirmation where confirmation.place_id = place.id) as is_verified,
      place.confidence,
      place.search_name,
      scored.similarity,
      extensions.ST_Distance(place.location, search.origin)::double precision as distance_meters
    from scored
    cross join search
    cross join best
    join public.places as place on place.id = scored.id
    where scored.similarity >= case when best.similarity >= search.strong then search.strong else search.fuzzy end
  ),
  -- Quantas pessoas têm visita pública em cada lugar encontrado (o RLS já tirou o que não aparece).
  visitors as (
    select visit.place_id, count(distinct visit.user_id) as people
    from public.visits as visit
    where visit.visibility = 'public'
      and visit.place_id in (select matches.id from matches)
    group by visit.place_id
  )
  select
    matches.id,
    matches.name,
    matches.address,
    matches.category,
    matches.is_visitable,
    matches.is_sensitive,
    matches.is_verified,
    matches.distance_meters
  from matches
  cross join search
  left join visitors on visitors.place_id = matches.id
  order by
    case when matches.search_name = search.term then 2 else round(matches.similarity::numeric, 1) end desc,
    matches.is_visitable desc,
    matches.distance_meters asc nulls last,
    coalesce(visitors.people, 0) desc,
    matches.confidence desc nulls last,
    matches.name,
    matches.id
  limit 10;
$$;

revoke execute on function public.search_places(text, double precision, double precision) from public, anon;
grant execute on function public.search_places(text, double precision, double precision) to authenticated;

drop function public.nearby_places(double precision, double precision);

create function public.nearby_places(p_latitude double precision, p_longitude double precision)
returns table (
  id uuid,
  name text,
  address text,
  category text,
  is_visitable boolean,
  is_sensitive boolean,
  is_verified boolean,
  distance_meters double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  with origin as (
    select extensions.ST_SetSRID(extensions.ST_MakePoint(p_longitude, p_latitude), 4326)::extensions.geography as point
    where p_latitude between -90 and 90
      and p_longitude between -180 and 180
      -- Sem o consentimento mais recente, não há origem, e a função não devolve nada.
      and coalesce((
        select consent.granted
        from public.consents as consent
        where consent.user_id = (select auth.uid())
          and consent.purpose = 'precise_location'
        order by consent.created_at desc
        limit 1
      ), false)
  )
  select
    place.id,
    place.name,
    place.address,
    coalesce(place.category_override, place.category),
    place.is_visitable,
    place.is_sensitive,
    place.status <> 'pending'
      or exists (select 1 from public.place_confirmations as confirmation where confirmation.place_id = place.id) as is_verified,
    extensions.ST_Distance(place.location, origin.point)::double precision as distance_meters
  from public.places as place
  cross join origin
  where place.status in ('active', 'pending')
    -- Só lugares para visitar: perto de mim, um escritório ou um condomínio só atrapalham.
    and place.is_visitable
    and extensions.ST_DWithin(
      place.location,
      origin.point,
      (select (value #>> '{}')::double precision from public.app_parameters where key = 'nearby_places_radius_meters')
    )
  order by distance_meters, place.name, place.id
  limit (select (value #>> '{}')::int from public.app_parameters where key = 'nearby_places_limit');
$$;

revoke execute on function public.nearby_places(double precision, double precision) from public, anon;
grant execute on function public.nearby_places(double precision, double precision) to authenticated;

-- 8. "Você quis dizer…?" (D4): os lugares de nome parecido em volta do ponto marcado. A posição é a
-- do lugar novo, não a da pessoa, e a função não grava nada. Roda com as permissões de quem chama.
create function public.similar_places(
  p_name text,
  p_latitude double precision,
  p_longitude double precision
)
returns table (
  id uuid,
  name text,
  address text,
  category text,
  is_visitable boolean,
  is_sensitive boolean,
  is_verified boolean,
  distance_meters double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  with wanted as (
    select
      private.normalize_search_text(
        left(p_name, (select (value #>> '{}')::int from public.app_parameters where key = 'search_max_length'))
      ) as term,
      extensions.ST_SetSRID(extensions.ST_MakePoint(p_longitude, p_latitude), 4326)::extensions.geography as point
    where p_latitude between -90 and 90
      and p_longitude between -180 and 180
  ),
  -- "materialized": primeiro quem está no raio (cerca de 130 lugares no centro de JF), e só neles a
  -- comparação dos nomes. Sem isso, o banco compara os 19 mil, e a pergunta leva 0,4 s.
  nearby as materialized (
    select
      place.id,
      place.name,
      place.other_names,
      place.address,
      coalesce(place.category_override, place.category) as category,
      place.is_visitable,
      place.is_sensitive,
      place.status <> 'pending'
        or exists (select 1 from public.place_confirmations as confirmation where confirmation.place_id = place.id) as is_verified,
      extensions.ST_Distance(place.location, wanted.point)::double precision as distance_meters
    from public.places as place
    cross join wanted
    where place.status in ('active', 'pending')
      and extensions.ST_DWithin(
        place.location,
        wanted.point,
        (select (value #>> '{}')::double precision from public.app_parameters where key = 'place_duplicate_radius_meters')
      )
  ),
  scored as (
    select
      nearby.*,
      -- O nome de um registro mesclado também vale (D1). greatest ignora o nulo de quem não tem.
      greatest(
        extensions.similarity(wanted.term, private.normalize_search_text(nearby.name)),
        extensions.similarity(wanted.term, private.normalize_search_text(nearby.other_names))
      ) as similarity
    from nearby
    cross join wanted
  )
  select
    scored.id,
    scored.name,
    scored.address,
    scored.category,
    scored.is_visitable,
    scored.is_sensitive,
    scored.is_verified,
    scored.distance_meters
  from scored
  where scored.similarity >= (
    select (value #>> '{}')::real from public.app_parameters where key = 'place_duplicate_similarity'
  )
  order by scored.similarity desc, scored.distance_meters, scored.id
  limit 5;
$$;

revoke execute on function public.similar_places(text, double precision, double precision) from public, anon;
grant execute on function public.similar_places(text, double precision, double precision) to authenticated;

-- 9. Cria o lugar e a primeira visita de uma vez: se a visita falha, o lugar também não fica. Lugar
-- sem visita é a "dica" da D6, só para usuário de confiança, e não existe no app.
--
-- Roda com as permissões do dono porque a API não escreve em places: este é o único caminho, e as
-- regras não têm como ser puladas. É segura porque: usa sempre auth.uid(), nunca um id recebido;
-- exige o cadastro completo; decide sozinha a cidade, a origem, a verificação e as marcas de
-- visitável e sensível; e a visita passa pelas mesmas regras de create_visit. O teste 00_guardrails
-- lista as funções assim.
--
-- Se outra pessoa já criou o mesmo lugar e ele ainda não apareceu, a visita entra nele: amigos que vão
-- juntos a um lugar novo não criam dois. A resposta é a de um lugar novo, mas quem entra pode notar
-- depois que o nome, a categoria ou o ponto são de outra pessoa. Não fica sabendo de quem. O risco
-- está no ADR 0014: é preciso acertar o nome e o ponto, e cada erro gasta um dos 5 lugares do dia.
--
-- p_device_*: onde a pessoa está, só para conferir se ela está no lugar. Exige o consentimento de
-- localização, e nada guarda essa posição (seção 9.1). O aparelho pode mentir: a segunda visita e as
-- sinalizações existem para isso.
create function public.create_visit_at_new_place(
  p_name text,
  p_category text,
  p_latitude double precision,
  p_longitude double precision,
  p_visited_on date,
  p_rating numeric,
  p_tag_ids text[] default '{}',
  p_visibility text default null,
  p_device_latitude double precision default null,
  p_device_longitude double precision default null
)
returns table (id uuid, visibility text, publish_on date, place_id uuid, is_verified boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_name text := btrim(regexp_replace(p_name, '\s+', ' ', 'g'));
  v_point extensions.geography;
  v_city_id uuid;
  v_is_visitable boolean;
  v_is_sensitive boolean;
  v_verified_by text;
  v_place_id uuid;
  v_place_is_known boolean;
begin
  -- Só quem concluiu o cadastro. "for update" põe em fila os pedidos da mesma pessoa: dois toques em
  -- "Salvar" não criam dois lugares nem passam do limite do dia.
  perform 1 from public.profiles_private as profile where profile.user_id = v_user_id for update;
  if not found then
    raise exception 'signup_required';
  end if;

  -- O nome: de 2 a 100 caracteres, com pelo menos 2 letras ou números, sem caracteres invisíveis.
  if v_name is null
    or char_length(v_name) not between 2 and 100
    or char_length(private.normalize_search_text(v_name)) < 2
    or v_name ~ '[[:cntrl:]\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]'
  then
    raise exception 'invalid_place_name';
  end if;

  -- A categoria diz se o lugar é visitável e se é sensível (D3 e D5).
  select bool_or(map.is_visitable), bool_or(map.is_sensitive)
  into v_is_visitable, v_is_sensitive
  from public.category_map as map
  where map.category = p_category;

  if v_is_visitable is null then
    raise exception 'invalid_place_category';
  end if;

  if p_latitude is null or p_longitude is null
    or p_latitude not between -90 and 90
    or p_longitude not between -180 and 180
  then
    raise exception 'invalid_place_position';
  end if;

  v_point := extensions.ST_SetSRID(extensions.ST_MakePoint(p_longitude, p_latitude), 4326)::extensions.geography;

  -- A cidade vem do ponto. Hoje o banco só tem as cidades do Brasil.
  select city.id into v_city_id
  from public.cities as city
  where extensions.ST_Covers(city.boundary, v_point)
  order by city.id
  limit 1;

  if v_city_id is null then
    raise exception 'place_outside_cities';
  end if;

  if (
    select count(*)
    from public.places as place
    where place.created_by = v_user_id
      and place.created_at > now() - interval '24 hours'
  ) >= (
    select (parameter.value #>> '{}')::int
    from public.app_parameters as parameter
    where parameter.key = 'place_create_daily_limit'
  ) then
    raise exception 'too_many_new_places';
  end if;

  -- Mesmo nome quase no mesmo ponto é o mesmo lugar (D4). Se a pessoa já o vê, o banco recusa e ela
  -- escolhe na busca. Se ele ainda não apareceu para ela, a visita entra nele, mais abaixo.
  select
    place.id,
    place.visible_at <= now()
      or exists (
        select 1 from public.visits as visit
        where visit.place_id = place.id
          and visit.user_id = v_user_id
      )
  into v_place_id, v_place_is_known
  from public.places as place
  where place.status in ('active', 'pending')
    and private.normalize_search_text(place.name) = private.normalize_search_text(v_name)
    and extensions.ST_DWithin(
      place.location,
      v_point,
      (
        select (parameter.value #>> '{}')::double precision
        from public.app_parameters as parameter
        where parameter.key = 'place_same_name_radius_meters'
      )
    )
  order by 2 desc, extensions.ST_Distance(place.location, v_point), place.id
  limit 1;

  if v_place_is_known then
    raise exception 'place_already_exists';
  end if;

  -- Etiqueta fora de uso: em create_visit quem recusa é o RLS, que não vale aqui dentro.
  if exists (
    select 1
    from unnest(coalesce(p_tag_ids, '{}')) as chosen (tag_id)
    left join public.tags as tag on tag.id = chosen.tag_id and tag.is_active
    where tag.id is null
  ) then
    raise exception 'invalid_tag';
  end if;

  if p_device_latitude between -90 and 90
    and p_device_longitude between -180 and 180
    -- Vale a resposta mais recente sobre a localização.
    and coalesce((
      select consent.granted
      from public.consents as consent
      where consent.user_id = v_user_id
        and consent.purpose = 'precise_location'
      order by consent.created_at desc
      limit 1
    ), false)
    and extensions.ST_DWithin(
      extensions.ST_SetSRID(extensions.ST_MakePoint(p_device_longitude, p_device_latitude), 4326)::extensions.geography,
      v_point,
      (
        select (parameter.value #>> '{}')::double precision
        from public.app_parameters as parameter
        where parameter.key = 'place_verify_radius_meters'
      )
    )
  then
    v_verified_by := 'gps';
  elsif (
    -- Usuário de confiança (D6): lugares verificados em número suficiente, e nenhum que já existia.
    select
      count(*) filter (
        where (place.status = 'active' and place.verified_by = 'gps')
          or exists (
            select 1 from public.place_confirmations as confirmation
            where confirmation.place_id = place.id
              and confirmation.effective_at <= now()
          )
      ) >= (
        select (parameter.value #>> '{}')::int
        from public.app_parameters as parameter
        where parameter.key = 'trusted_user_min_places'
      )
      and count(*) filter (where place.status = 'merged') = 0
    from public.places as place
    where place.created_by = v_user_id
  ) then
    v_verified_by := 'trusted_user';
  end if;

  if v_place_id is null then
    -- "infinity": o gatilho da visita, logo abaixo, põe a hora em que o lugar aparece.
    insert into public.places as place (
      name, location, city_id, category, is_visitable, is_sensitive, origin, status, created_by,
      verified_by, visible_at
    )
    values (
      v_name, v_point, v_city_id, p_category, v_is_visitable, v_is_sensitive, 'user',
      case when v_verified_by is null then 'pending' else 'active' end,
      v_user_id, v_verified_by, 'infinity'
    )
    returning place.id into v_place_id;
  elsif v_is_sensitive then
    -- A outra pessoa pode ter escolhido uma categoria comum. Vale a proteção que esta pessoa viu (D5).
    p_visibility := coalesce(p_visibility, 'private');
  end if;

  return query
    select visit.id, visit.visibility, visit.publish_on, v_place_id, v_verified_by is not null
    from public.create_visit(v_place_id, p_visited_on, p_rating, p_tag_ids, p_visibility) as visit;
exception
  -- Nota fora da regra, data vazia e afins: o Postgres manda a linha recusada inteira na mensagem, com
  -- o id do lugar. Quem errasse de propósito descobriria, sem gravar nada, um lugar que ainda não
  -- apareceu. O código do erro continua o mesmo; os detalhes não saem.
  when integrity_constraint_violation then
    raise exception 'invalid_visit' using errcode = sqlstate;
end;
$$;

revoke execute on function public.create_visit_at_new_place(
  text, text, double precision, double precision, date, numeric, text[], text, double precision, double precision
) from public, anon;
grant execute on function public.create_visit_at_new_place(
  text, text, double precision, double precision, date, numeric, text[], text, double precision, double precision
) to authenticated;

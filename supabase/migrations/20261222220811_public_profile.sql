-- Fatia 8, Entrega 2: o perfil de outra pessoa. Números e mapa calculados só com as visitas que quem
-- vê tem permissão de ver (seção 9.3, ADR 0005). Decisões técnicas no ADR 0019.

-- 1. A regra "outra pessoa pode ver esta visita?" num lugar só. Até aqui ela vivia dentro da política
--    de leitura de visits; agora a política e os agregados do perfil chamam a mesma função, e um teste
--    confere que os dois concordam. Roda com as permissões de quem chama, e por isso as regras de
--    follows e de profiles_private continuam valendo dentro dela. Sem "set search_path": uma função
--    SQL sem configuração própria pode ser embutida na consulta pelo Postgres, o que mantém a política
--    rápida; os nomes são todos qualificados.
create function private.visit_visible_to_viewer(p_owner_id uuid, p_visibility text, p_publish_at timestamptz)
returns boolean
language sql
stable
security invoker
as $$
  select
    p_publish_at <= now()
    and (
      p_visibility = 'public'
      or (
        p_visibility = 'followers'
        and exists (
          select 1
          from public.follows as follow
          where follow.follower_id = (select auth.uid())
            and follow.followee_id = p_owner_id
            and follow.status = 'active'
        )
      )
    )
    -- Só quem concluiu o cadastro (18+) vê os outros.
    and exists (
      select 1 from public.profiles_private as me
      where me.user_id = (select auth.uid())
    );
$$;

revoke execute on function private.visit_visible_to_viewer(uuid, text, timestamptz) from public, anon;
grant execute on function private.visit_visible_to_viewer(uuid, text, timestamptz) to authenticated;

-- A dona vê sempre; outra pessoa, só pela regra acima. O resultado é o mesmo de antes.
drop policy visits_select_visible on public.visits;
create policy visits_select_visible on public.visits
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.visit_visible_to_viewer(user_id, visibility, publish_at)
  );

-- 2. O eixo Onde do perfil só aparece a partir de um mínimo de visitas (seção 7.12). O valor estava
--    fixo no app; passa a ser parâmetro, lido pelo perfil próprio e pelo público.
insert into public.app_parameters (key, value, description) values (
  'profile_axis_min_visits',
  '10',
  'Perfil: visitas mínimas (visíveis para quem vê) para mostrar o eixo Onde, a parcela de visitas em viagem (seção 7.12).'
);

-- 3. Os @ que já são endereços do perfil (/perfil/completar e /perfil/ja-estive) não podem ser de
--    ninguém. O segundo já era impossível pela regra do @ (sem hífen); fica aqui por clareza.
alter table public.profiles
  add constraint profiles_username_reserved check (username not in ('completar', 'ja-estive'));

-- 4. O perfil de outra pessoa: o que quem chama pode ver dela, numa linha só. Roda com as permissões
--    do dono porque precisa de is_resident, uma coluna que a API não entrega a ninguém (ADR 0011), e de
--    show_home_city, que só a dona lê. É segura porque só devolve números somados e o que a dona
--    liberou: nenhum lugar, nenhuma data, nenhuma hora. Cada visita só entra se
--    visit_visible_to_viewer disser que quem chama pode vê-la, a mesma regra da política de visits;
--    para a própria dona, a função mostra a visão dos outros (é o "ver como os outros veem"). Sem
--    sessão, ou sem cadastro concluído, ou sem o @, não devolve linha. O teste 00_guardrails lista as
--    funções assim.
create function public.profile_summary(p_username text)
returns table (
  user_id uuid,
  name text,
  username text,
  home_city_name text,
  home_city_state text,
  countries integer,
  cities integer,
  places integer,
  visits integer,
  travel_visits integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with viewer as (
    select (select auth.uid()) as id
  ),
  owner as (
    select profile.id, profile.name, profile.username, settings.show_home_city, settings.home_city_id
    from public.profiles as profile
    join public.profiles_private as settings on settings.user_id = profile.id
    where profile.username = p_username
      and (select viewer.id from viewer) is not null
      and exists (select 1 from public.profiles_private as me where me.user_id = (select viewer.id from viewer))
  ),
  visible as (
    select visit.place_id, visit.is_resident, place.city_id, city.country_id, country.iso_code
    from owner
    join public.visits as visit on visit.user_id = owner.id
    join public.places as place on place.id = visit.place_id
    join public.cities as city on city.id = place.city_id
    join public.countries as country on country.id = city.country_id
    where private.visit_visible_to_viewer(visit.user_id, visit.visibility, visit.publish_at)
  )
  select
    owner.id,
    owner.name,
    owner.username,
    case when owner.show_home_city then home.name end,
    case when owner.show_home_city then home.state end,
    -- Área em disputa não conta como país (ADR 0016): o código X, fora dos quatro que contam.
    (select count(distinct visible.country_id) from visible
      where visible.iso_code !~ '^X[A-Z]$' or visible.iso_code in ('XE', 'XJ', 'XK', 'XS'))::integer,
    (select count(distinct visible.city_id) from visible)::integer,
    (select count(distinct visible.place_id) from visible)::integer,
    (select count(*) from visible)::integer,
    (select count(*) from visible where not visible.is_resident)::integer
  from owner
  left join public.cities as home on home.id = owner.home_city_id;
$$;

revoke execute on function public.profile_summary(text) from public, anon;
grant execute on function public.profile_summary(text) to authenticated;

-- 5. O mapa grosso do perfil de outra pessoa (seção 9.3, teste de aceitação 7): uma linha por cidade com
--    visita visível, com o ponto da cidade e quantos lugares distintos visíveis ela tem. Nenhum ponto de
--    lugar, nenhuma cidade marcada em "Já estive" (que é privada) e nenhum rótulo de residência: a
--    cidade onde a pessoa mora aparece como qualquer outra. Roda com as permissões do dono pelo mesmo
--    motivo da função acima e com as mesmas proteções.
create function public.profile_map(p_username text)
returns table (
  city_id uuid,
  name text,
  state text,
  country_code text,
  country_name text,
  latitude double precision,
  longitude double precision,
  places integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with viewer as (
    select (select auth.uid()) as id
  ),
  owner as (
    select profile.id
    from public.profiles as profile
    where profile.username = p_username
      and (select viewer.id from viewer) is not null
      and exists (select 1 from public.profiles_private as me where me.user_id = (select viewer.id from viewer))
  ),
  visible as (
    select distinct visit.place_id, place.city_id
    from owner
    join public.visits as visit on visit.user_id = owner.id
    join public.places as place on place.id = visit.place_id
    where private.visit_visible_to_viewer(visit.user_id, visit.visibility, visit.publish_at)
  )
  select
    city.id,
    city.name,
    city.state,
    country.iso_code,
    country.name,
    extensions.ST_Y(city.location::extensions.geometry),
    extensions.ST_X(city.location::extensions.geometry),
    count(*)::integer
  from visible
  join public.cities as city on city.id = visible.city_id
  join public.countries as country on country.id = city.country_id
  group by city.id, city.name, city.state, country.iso_code, country.name, city.location
  order by count(*) desc, city.name, city.state;
$$;

revoke execute on function public.profile_map(text) from public, anon;
grant execute on function public.profile_map(text) to authenticated;

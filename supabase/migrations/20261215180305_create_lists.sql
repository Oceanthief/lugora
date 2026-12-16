-- Fatia 4.3: o "Quero ir" de verdade (seção 7.14). Uma estrutura só para as listas: o "Quero ir",
-- privado, agora; as listas de curadoria, públicas, na Fase 2. Título, visibilidade e endereço
-- público entram com elas, junto com as regras de quem pode ver.

-- 1. Listas. Por enquanto só o "Quero ir", uma por pessoa. O app a cria na primeira vez que a
-- pessoa salva um lugar.
create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- "curated" (curadoria) entra na Fase 2, com as regras de lista pública.
  kind text not null default 'want_to_go' check (kind in ('want_to_go')),
  created_at timestamptz not null default now(),
  constraint lists_one_per_kind unique (user_id, kind)
);

alter table public.lists enable row level security;

-- O "Quero ir" é privado: só a dona vê e cria a própria lista.
create policy lists_select_own on public.lists
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy lists_insert_own on public.lists
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Sem update e sem delete: a lista não muda, e some junto com a conta.

revoke all on table public.lists from anon, authenticated;
-- user_id é lido pelas regras dos itens, que conferem o dono da lista. A pessoa só enxerga a
-- própria lista, então só lê o próprio id.
grant select (id, user_id, kind, created_at) on table public.lists to authenticated;
-- user_id vem do padrão (auth.uid()): ninguém escolhe de quem é a lista.
grant insert (kind) on table public.lists to authenticated;

-- 2. Itens das listas: o lugar e, se a pessoa quiser, o link de onde ela o viu.
create table public.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  place_id uuid not null references public.places (id),
  -- "Onde eu vi". O app confere o site (TikTok, Instagram, YouTube ou Google Maps). O banco garante o
  -- mínimo, mesmo para quem chama a API direto: só https, sem espaços e com tamanho limitado. Isso
  -- barra links como "javascript:", que rodariam código ao serem abertos.
  source_url text check (
    source_url is null
    or (source_url ~ '^https://[^\s/]+' and source_url !~ '\s' and char_length(source_url) <= 2048)
  ),
  created_at timestamptz not null default now(),
  constraint list_items_place_once unique (list_id, place_id)
);

create index list_items_place_id_idx on public.list_items (place_id);

alter table public.list_items enable row level security;

-- Cada operação confere que a lista é da pessoa logada. Ninguém mais vê, põe ou tira itens.
create policy list_items_select_own on public.list_items
  for select to authenticated
  using (exists (select 1 from public.lists as list where list.id = list_items.list_id and list.user_id = (select auth.uid())));

-- Ao salvar, o lugar também precisa estar visível para a pessoa (ativo ou fechado). A consulta a
-- places passa pelo RLS dela, então lugares pendentes e mesclados ficam de fora, como na busca.
create policy list_items_insert_own on public.list_items
  for insert to authenticated
  with check (
    exists (select 1 from public.lists as list where list.id = list_items.list_id and list.user_id = (select auth.uid()))
    and exists (select 1 from public.places as place where place.id = list_items.place_id)
  );

create policy list_items_delete_own on public.list_items
  for delete to authenticated
  using (exists (select 1 from public.lists as list where list.id = list_items.list_id and list.user_id = (select auth.uid())));

-- Sem update: para trocar o link, a pessoa tira o lugar e salva de novo.

revoke all on table public.list_items from anon, authenticated;
grant select (id, list_id, place_id, source_url, created_at) on table public.list_items to authenticated;
grant insert (list_id, place_id, source_url) on table public.list_items to authenticated;
grant delete on table public.list_items to authenticated;

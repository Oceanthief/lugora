import "server-only";

import type { DiaryVisit } from "@/lib/profile-visual";
import { DEFAULT_MAX_FAVORITES } from "@/lib/profile-visual";

import { withSignedUrls, type PhotoRow } from "./photos";
import { createClient } from "./server";

/**
 * O Diário de uma pessoa: as visitas dela que quem está logado pode ver. Para a própria pessoa, todas;
 * para outra, o RLS de visits e de photos entrega só as visíveis (ADR 0019). Um pedido só, com o lugar
 * e as fotos; os links das fotos saem com a sessão de quem pede, então só saem os que ela pode ver.
 *
 * Com `asOthersSee`, a própria pessoa vê o que uma desconhecida veria ("ver como os outros veem"):
 * só as visitas públicas já publicadas, que o banco aponta (`my_published_visits`), porque a data de
 * publicação não sai pela API (ADR 0011).
 */
export async function getDiary(
  userId: string,
  username: string,
  options: { asOthersSee?: boolean } = {},
): Promise<DiaryVisit[]> {
  const supabase = await createClient();
  const [{ data: rows, error }, { data: firsts }, { data: published, error: publishedError }] = await Promise.all([
    supabase
      .from("visits")
      .select(
        "id, place_id, visited_on, rating, places(name, category, category_override), photos(id, path, thumbnail_path, width, height, alt_text, position)",
      )
      .eq("user_id", userId)
      .order("visited_on", { ascending: false }),
    supabase.rpc("first_to_register_visits", { p_username: username }),
    options.asOthersSee ? supabase.rpc("my_published_visits") : Promise.resolve({ data: null, error: null }),
  ]);
  if (error || publishedError) throw new Error("Não conseguimos carregar o diário.", { cause: error ?? publishedError });
  const publishedIds = published ? new Set(published.map((row) => row.visit_id)) : null;
  const data = publishedIds ? (rows ?? []).filter((visit) => publishedIds.has(visit.id)) : rows;

  // A primeira foto de cada visita é a que aparece na lista.
  const covers: PhotoRow[] = [];
  for (const visit of data ?? []) {
    const first = [...visit.photos].sort((a, b) => a.position - b.position)[0];
    if (first) covers.push(first);
  }
  const stored = new Map((await withSignedUrls(supabase, covers)).map((photo) => [photo.id, photo]));
  const firstIds = new Set((firsts ?? []).map((row) => row.visit_id));

  return (data ?? []).flatMap((visit) => {
    const place = visit.places;
    if (!place) return [];
    const first = [...visit.photos].sort((a, b) => a.position - b.position)[0];
    return [
      {
        id: visit.id,
        placeId: visit.place_id,
        placeName: place.name,
        // A correção feita por quem usa o app vale mais que a categoria importada (D3).
        category: place.category_override ?? place.category,
        visitedOn: visit.visited_on,
        rating: Number(visit.rating),
        photo: (first && stored.get(first.id)) ?? null,
        isFirst: firstIds.has(visit.id),
      },
    ];
  });
}

/** Os favoritos de uma pessoa, na ordem. Para outra pessoa, o RLS só entrega os que vêm de visita visível. */
export async function getFavorites(userId: string): Promise<{ position: number; placeId: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("favorite_places")
    .select("position, place_id")
    .eq("user_id", userId)
    .order("position");
  if (error) throw new Error("Não conseguimos carregar os favoritos.", { cause: error });
  return (data ?? []).map((row) => ({ position: row.position, placeId: row.place_id }));
}

/** A bio, que qualquer pessoa logada lê, como o nome e o @. */
export async function getBio(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("bio").eq("id", userId).maybeSingle();
  return data?.bio ?? null;
}

/** Quantos favoritos cabem, de app_parameters. */
export async function getMaxFavorites(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.from("app_parameters").select("value").eq("key", "profile_max_favorites").maybeSingle();
  const value = data?.value;
  return typeof value === "number" && value > 0 ? value : DEFAULT_MAX_FAVORITES;
}

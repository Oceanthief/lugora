import "server-only";

import {
  DEFAULT_FEED_PAGE_SIZE,
  DEFAULT_TRENDING_WINDOW_DAYS,
  type FeedItem,
  type TrendingPlace,
} from "@/lib/feed";

import { withSignedUrls, type PhotoRow } from "./photos";
import { createClient } from "./server";

/**
 * O feed (seção 7.13): as visitas de quem a pessoa segue, pela view `feed_visits`, que roda com as
 * permissões dela e herda o RLS de visits (ADR 0019). A view traz só os ids e os números; pessoa,
 * lugar, fotos e ocasiões vêm em pedidos separados, cada um pelo próprio RLS. Os links das fotos saem
 * com a sessão de quem pede. Só a data da visita, nunca a hora.
 */
export async function getFeed(limit: number): Promise<FeedItem[]> {
  const supabase = await createClient();
  const { data: visits, error } = await supabase
    .from("feed_visits")
    .select("id, user_id, place_id, visited_on, rating")
    .order("visited_on", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  if (error)
    throw new Error("Não conseguimos carregar o feed.", { cause: error });
  if (!visits || visits.length === 0) return [];

  const visitIds = visits.map((visit) => visit.id);
  const userIds = [...new Set(visits.map((visit) => visit.user_id))];
  const placeIds = [...new Set(visits.map((visit) => visit.place_id))];
  const [{ data: people }, { data: places }, { data: photos }, { data: tags }] =
    await Promise.all([
      supabase.from("profiles").select("id, name, username").in("id", userIds),
      supabase
        .from("places")
        .select("id, name, category, category_override, cities(name)")
        .in("id", placeIds),
      supabase
        .from("photos")
        .select(
          "id, visit_id, path, thumbnail_path, width, height, alt_text, position",
        )
        .in("visit_id", visitIds)
        .order("position"),
      supabase
        .from("visit_tags")
        .select("visit_id, tag_id")
        .in("visit_id", visitIds),
    ]);

  // A primeira foto de cada visita é a que aparece no cartão.
  const firstPhoto = new Map<string, PhotoRow>();
  for (const photo of photos ?? []) {
    if (!firstPhoto.has(photo.visit_id)) firstPhoto.set(photo.visit_id, photo);
  }
  const stored = new Map(
    (await withSignedUrls(supabase, [...firstPhoto.values()])).map((photo) => [
      photo.id,
      photo,
    ]),
  );
  const peopleById = new Map(
    (people ?? []).map((person) => [person.id, person]),
  );
  const placesById = new Map((places ?? []).map((place) => [place.id, place]));
  const occasionsByVisit = new Map<string, string[]>();
  for (const tag of tags ?? []) {
    occasionsByVisit.set(tag.visit_id, [
      ...(occasionsByVisit.get(tag.visit_id) ?? []),
      tag.tag_id,
    ]);
  }

  return visits.flatMap((visit) => {
    const person = peopleById.get(visit.user_id);
    const place = placesById.get(visit.place_id);
    if (!person || !place) return [];
    const photo = firstPhoto.get(visit.id);
    return [
      {
        id: visit.id,
        user: { id: person.id, name: person.name, username: person.username },
        placeId: visit.place_id,
        placeName: place.name,
        // A correção feita por quem usa o app vale mais que a categoria importada (D3).
        category: place.category_override ?? place.category,
        cityName: place.cities?.name ?? "",
        visitedOn: visit.visited_on,
        rating: Number(visit.rating),
        occasions: occasionsByVisit.get(visit.id) ?? [],
        photo: (photo && stored.get(photo.id)) ?? null,
      },
    ];
  });
}

/** "Em alta na cidade": o banco conta e escolhe; aqui só saem os links das fotos. */
export async function getTrending(): Promise<TrendingPlace[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("trending_places");
  if (error)
    throw new Error("Não conseguimos carregar o Em alta.", { cause: error });
  const rows = data ?? [];
  const photoRows: PhotoRow[] = rows.flatMap((row) =>
    row.photo_id &&
    row.photo_path &&
    row.photo_thumbnail_path &&
    row.photo_width &&
    row.photo_height
      ? [
          {
            id: row.photo_id,
            path: row.photo_path,
            thumbnail_path: row.photo_thumbnail_path,
            width: row.photo_width,
            height: row.photo_height,
            alt_text: row.photo_alt_text,
          },
        ]
      : [],
  );
  const stored = new Map(
    (await withSignedUrls(supabase, photoRows)).map((photo) => [
      photo.id,
      photo,
    ]),
  );
  return rows.map((row) => ({
    placeId: row.place_id,
    name: row.name,
    category: row.category,
    cityName: row.city_name,
    people: row.people,
    photo: (row.photo_id ? stored.get(row.photo_id) : null) ?? null,
  }));
}

async function readParameter(key: string, fallback: number): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_parameters")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  const value = data?.value;
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : fallback;
}

/** Visitas por página do feed, de app_parameters. */
export const getFeedPageSize = () =>
  readParameter("feed_page_size", DEFAULT_FEED_PAGE_SIZE);

/** A janela do "Em alta", em dias, de app_parameters. */
export const getTrendingWindowDays = () =>
  readParameter("trending_window_days", DEFAULT_TRENDING_WINDOW_DAYS);

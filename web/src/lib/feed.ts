import type { StoredPhoto } from "@/lib/photos";

/** O feed (seção 7.13) e o "Em alta" (decisão de 04/12/2026): o que não depende do banco. */

export type FeedItem = {
  id: string;
  user: { id: string; name: string; username: string };
  placeId: string;
  placeName: string;
  category: string | null;
  cityName: string;
  visitedOn: string;
  rating: number;
  occasions: readonly string[];
  photo: StoredPhoto | null;
};

export type TrendingPlace = {
  placeId: string;
  name: string;
  category: string | null;
  cityName: string;
  people: number;
  photo: StoredPhoto | null;
};

export const DEFAULT_FEED_PAGE_SIZE = 20;
export const DEFAULT_TRENDING_WINDOW_DAYS = 28;
/** No celular, o "Em alta" entra depois desta visita (identidade.md, "Feed"). */
export const TRENDING_AFTER = 2;
/** Quantos lugares entram em "Seus últimos lugares", no computador. */
export const YOUR_LATEST_COUNT = 4;

/** A quantidade de páginas pedida pelo endereço (`?mais=2`): inteiro a partir de 1, com teto. */
export function pagesFromQuery(
  raw: string | string[] | undefined,
  max = 50,
): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isInteger(parsed) || parsed < 1) return 1;
  return Math.min(parsed, max);
}

/** Quantas visitas pedir para mostrar `pages` páginas de uma vez. */
export function feedLimit(pages: number, pageSize: number): number {
  return pages * pageSize;
}

/** Se vale mostrar "Carregar mais": a lista veio cheia. */
export function hasMore(count: number, limit: number): boolean {
  return count >= limit;
}

/** As últimas visitas da própria pessoa, para a coluna do computador. */
export function latestPlaces<T extends { lastVisitedOn: string; name: string }>(
  places: readonly T[],
  count = YOUR_LATEST_COUNT,
): T[] {
  return [...places]
    .sort(
      (a, b) =>
        b.lastVisitedOn.localeCompare(a.lastVisitedOn) ||
        a.name.localeCompare(b.name, "pt-BR"),
    )
    .slice(0, count);
}

/** "28 dias" vira "4 semanas" no texto; dias quebrados arredondam para cima. */
export function weeksFromDays(days: number): number {
  return Math.max(1, Math.ceil(days / 7));
}

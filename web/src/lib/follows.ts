/** Seguir e perfil privado (Fatia 9, Entrega 1; seção 7.13): o que não depende do banco. */

/** A relação de quem vê com um perfil: nada, pedido enviado ou seguindo. */
export type FollowState = "none" | "pending" | "active";

export function isFollowState(value: unknown): value is FollowState {
  return value === "none" || value === "pending" || value === "active";
}

/** Menos que isso não procura: a lista viria enorme. */
export const PEOPLE_QUERY_MIN_LENGTH = 2;
export const PEOPLE_QUERY_MAX_LENGTH = 40;
/** Quantas pessoas a busca mostra. */
export const PEOPLE_RESULTS_LIMIT = 10;

/**
 * O texto da busca de pessoas, pronto para o filtro da API: só letras, números, espaço, @, ponto,
 * traço e _. O resto sai, porque vírgula e parênteses têm significado no filtro. Devolve null quando
 * sobra pouco.
 */
export function normalizePeopleQuery(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .normalize("NFC")
    .replace(/[^\p{L}\p{N} @._-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, PEOPLE_QUERY_MAX_LENGTH);
  return cleaned.length >= PEOPLE_QUERY_MIN_LENGTH ? cleaned : null;
}

/** "@maria" procura pelo @; o resto procura pelo nome e pelo @. */
export function peopleQueryTerms(query: string): { name: string | null; username: string } {
  if (query.startsWith("@")) return { name: null, username: query.slice(1).toLowerCase() };
  return { name: query, username: query.toLowerCase().replace(/\s+/g, "_") };
}

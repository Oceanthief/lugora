/**
 * "Informar problema" num lugar (D2 e D3), sem rede nem banco: coberto por
 * place-flags.test.ts. O banco confere tudo de novo em flag_place.
 */

import { isNewPlaceCategory } from "./categories";

/** A mesma lista do banco (place_flags.kind), na ordem em que aparece na tela. */
export const placeFlagKinds = [
  "closed_permanently",
  "closed_temporarily",
  "moved",
  "wrong_category",
  "duplicate",
] as const;

export type PlaceFlagKind = (typeof placeFlagKinds)[number];

export type PlaceFlagError =
  | "kindRequired"
  | "categoryRequired"
  | "sameCategory"
  | "notEnoughVisits"
  | "placeUnavailable";

/** O que aconteceu com o lugar depois do aviso. */
export type PlaceFlagOutcome = "received" | "closed" | "corrected";

/** O valor de `place_flag_min_visits`, se o banco não responder. */
export const DEFAULT_FLAG_MIN_VISITS = 3;

export function isPlaceFlagKind(value: unknown): value is PlaceFlagKind {
  return (placeFlagKinds as readonly unknown[]).includes(value);
}

/** A mesma conferência na tela e na Server Action, que recebe qualquer coisa pela rede. */
export function validatePlaceFlag(kind: unknown, category: unknown): "kindRequired" | "categoryRequired" | null {
  if (!isPlaceFlagKind(kind)) return "kindRequired";
  if (kind === "wrong_category" && !isNewPlaceCategory(category)) return "categoryRequired";
  return null;
}

/** O banco recusa com um código. Os que a pessoa entende viram um aviso; o resto, "não conseguimos enviar". */
export function placeFlagErrorFromDatabase(message: string | undefined): PlaceFlagError | null {
  switch (message) {
    case "not_enough_visits":
      return "notEnoughVisits";
    case "same_place_category":
      return "sameCategory";
    case "invalid_place_category":
      return "categoryRequired";
    case "place_not_found":
    case "place_not_visitable":
      return "placeUnavailable";
    default:
      return null;
  }
}

/** Compara com o lugar lido depois do aviso: a função do banco não devolve nada. */
export function placeFlagOutcome(
  place: { status: string; category: string | null } | null,
  kind: PlaceFlagKind,
  suggestedCategory: string | null,
): PlaceFlagOutcome {
  if (kind === "closed_permanently" && place?.status === "closed") return "closed";
  if (kind === "wrong_category" && place !== null && place.category === suggestedCategory) return "corrected";
  return "received";
}

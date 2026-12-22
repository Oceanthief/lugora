/**
 * "Completar depois" (seção 7.1) e a foto do cartão do mapa. Sem rede nem banco: a tela, o perfil e o
 * cartão usam as mesmas regras, testadas aqui.
 *
 * A foto é de uma visita, mas a lista fala de lugares (decisão do Victor, 22/12/2026): um lugar fica
 * completo quando qualquer visita a ele tem foto, e a foto nova vai para a visita mais recente.
 */

import type { Visibility } from "./visit-draft";
import type { MyVisitedPlace } from "./visited-places";

export type VisitRef = { id: string; placeId: string; visitedOn: string; visibility: Visibility };

export type PlaceToComplete = {
  id: string;
  name: string;
  category: string | null;
  /** AAAA-MM-DD. */
  lastVisitedOn: string;
  /** A visita mais recente: é nela que a foto entra. */
  visit: { id: string; visibility: Visibility };
};

export type CityToComplete = { city: MyVisitedPlace["city"]; places: PlaceToComplete[] };

/**
 * A visita mais recente vem primeiro. No mesmo dia, a ordem pelo id só serve para dar sempre a mesma
 * resposta: a hora do registro não sai pela API (seção 9.3).
 */
function newestFirst(a: { visitedOn: string; id: string }, b: { visitedOn: string; id: string }): number {
  // Datas AAAA-MM-DD podem ser comparadas como texto.
  return b.visitedOn.localeCompare(a.visitedOn) || b.id.localeCompare(a.id);
}

/** Os lugares sem nenhuma foto, por cidade: primeiro as cidades com mais lugares, e neles a visita mais recente. */
export function placesToComplete(
  places: readonly MyVisitedPlace[],
  visits: readonly VisitRef[],
  visitIdsWithPhoto: ReadonlySet<string>,
): CityToComplete[] {
  const latest = new Map<string, VisitRef>();
  const placesWithPhoto = new Set<string>();
  for (const visit of [...visits].sort(newestFirst)) {
    if (!latest.has(visit.placeId)) latest.set(visit.placeId, visit);
    if (visitIdsWithPhoto.has(visit.id)) placesWithPhoto.add(visit.placeId);
  }

  const byCity = new Map<string, CityToComplete>();
  for (const place of places) {
    const visit = latest.get(place.id);
    if (!visit || placesWithPhoto.has(place.id)) continue;
    const group = byCity.get(place.city.id) ?? { city: place.city, places: [] };
    group.places.push({
      id: place.id,
      name: place.name,
      category: place.category,
      lastVisitedOn: visit.visitedOn,
      visit: { id: visit.id, visibility: visit.visibility },
    });
    byCity.set(place.city.id, group);
  }

  const groups = [...byCity.values()];
  for (const group of groups) {
    group.places.sort(
      (a, b) => b.lastVisitedOn.localeCompare(a.lastVisitedOn) || a.name.localeCompare(b.name, "pt-BR"),
    );
  }
  return groups.sort(
    (a, b) => b.places.length - a.places.length || a.city.name.localeCompare(b.city.name, "pt-BR"),
  );
}

export function countPlacesToComplete(groups: readonly CityToComplete[]): number {
  return groups.reduce((total, group) => total + group.places.length, 0);
}

/** A foto do cartão do lugar: a primeira da visita mais recente que tem foto. */
export function latestPlacePhoto<P extends { position: number }>(
  visits: readonly { id: string; visitedOn: string; photos: readonly P[] }[],
): P | null {
  const visit = [...visits].sort(newestFirst).find((item) => item.photos.length > 0);
  if (!visit) return null;
  return [...visit.photos].sort((a, b) => a.position - b.position)[0] ?? null;
}

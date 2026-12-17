/**
 * As cidades marcadas em "Já estive": a pessoa diz que esteve lá, sem registrar um lugar. Só ela vê.
 * Sem rede nem banco: coberto por marked-cities.test.ts.
 */

import type { LngLat } from "./visited-places";

/** O ano mais antigo que dá para escolher, o mesmo limite do banco. */
export const FIRST_YEAR = 1900;

/** Uma cidade da busca do mundo inteiro. */
export type WorldCity = {
  id: string;
  name: string;
  state: string | null;
  countryName: string;
};

export type MarkedCity = WorldCity & {
  countryCode: string;
  /** Território (Porto Rico, Aruba…): por enquanto, não conta como país (Entrega 3 da Fatia 6). */
  isTerritory: boolean;
  location: LngLat;
  /** Opcional. Aparece só no perfil. */
  visitedYear: number | null;
};

/** Onde a cidade fica: "MG, Brasil", ou só "Japão" quando não há estado. */
export function cityPlace(city: Pick<WorldCity, "state" | "countryName">): string {
  return city.state ? `${city.state}, ${city.countryName}` : city.countryName;
}

/** Em ordem alfabética, para achar uma cidade na lista. */
export function sortCities<T extends WorldCity>(cities: readonly T[]): T[] {
  return [...cities].sort(
    (a, b) => a.name.localeCompare(b.name, "pt-BR") || cityPlace(a).localeCompare(cityPlace(b), "pt-BR"),
  );
}

/** Sem ano também vale. Ano futuro, não: ninguém esteve lá ainda. */
export function isVisitedYear(value: unknown, currentYear: number): value is number | null {
  return (
    value === null ||
    (typeof value === "number" && Number.isInteger(value) && value >= FIRST_YEAR && value <= currentYear)
  );
}

/** Do ano atual para trás. */
export function yearOptions(currentYear: number): number[] {
  return Array.from({ length: currentYear - FIRST_YEAR + 1 }, (_, index) => currentYear - index);
}

/** O que a lista da tela mostra de cada cidade marcada. */
export type MarkedCityItem = WorldCity & Pick<MarkedCity, "visitedYear">;

export type MarkedCityChange =
  | { type: "mark"; city: WorldCity }
  | { type: "unmark"; cityId: string }
  | { type: "year"; cityId: string; year: number | null };

/** A lista como ela vai ficar, para a tela mudar na hora, antes de o servidor responder. */
export function applyChange(cities: readonly MarkedCityItem[], change: MarkedCityChange): readonly MarkedCityItem[] {
  switch (change.type) {
    case "mark":
      return cities.some((city) => city.id === change.city.id)
        ? cities
        : sortCities([...cities, { ...change.city, visitedYear: null }]);
    case "unmark":
      return cities.filter((city) => city.id !== change.cityId);
    case "year":
      return cities.map((city) => (city.id === change.cityId ? { ...city, visitedYear: change.year } : city));
  }
}

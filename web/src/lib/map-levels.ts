/**
 * As faixas de cor do mapa (seção 7.4, camada 2): cada cidade e cada país ganham
 * um nível de 1 a 4 pelo número de lugares distintos visitados neles. Visitar o
 * mesmo lugar de novo não esquenta o mapa. Sem rede nem banco: coberto por
 * map-levels.test.ts.
 */

import { isDisputedArea } from "./countries";
import type { MarkedCity } from "./marked-cities";
import type { LngLat, MyVisitedPlace } from "./visited-places";

/** Onde começa cada nível, em lugares distintos. O valor que vale vem do banco (`map_city_levels`). */
export const DEFAULT_CITY_LEVELS: readonly number[] = [1, 2, 6, 16];
/** O mesmo para os países (`map_country_levels`). */
export const DEFAULT_COUNTRY_LEVELS: readonly number[] = [1, 2, 11, 31];

/** Confere o parâmetro que vem do banco: 4 números inteiros, crescentes, a partir de 1. */
export function isLevelList(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((item, index) => Number.isInteger(item) && item >= 1 && (index === 0 || item > value[index - 1]))
  );
}

/** O nível de 1 a 4 de quem tem `places` lugares distintos; 0 se ainda não chega ao primeiro. */
export function levelFor(places: number, levels: readonly number[]): number {
  let level = 0;
  levels.forEach((start, index) => {
    if (places >= start) level = index + 1;
  });
  return level;
}

/** O intervalo de cada nível, para a legenda: [1, 1], [2, 5], [6, 15], [16, null]. */
export function levelRanges(levels: readonly number[]): [from: number, to: number | null][] {
  return levels.map((start, index) => [start, index + 1 < levels.length ? levels[index + 1] - 1 : null]);
}

export type CitySummary = {
  id: string;
  name: string;
  state: string | null;
  countryCode: string;
  location: LngLat;
  /** Lugares distintos visitados na cidade. */
  places: number;
  level: number;
};

/** As cidades do mapa, da que tem mais lugares para a que tem menos. */
export function summarizeCities(
  places: readonly Pick<MyVisitedPlace, "id" | "city">[],
  levels: readonly number[],
): CitySummary[] {
  const byCity = new Map<string, { city: MyVisitedPlace["city"]; placeIds: Set<string> }>();
  for (const place of places) {
    const entry = byCity.get(place.city.id) ?? { city: place.city, placeIds: new Set<string>() };
    entry.placeIds.add(place.id);
    byCity.set(place.city.id, entry);
  }

  return [...byCity.values()]
    .map(({ city, placeIds }) => ({
      id: city.id,
      name: city.name,
      state: city.state,
      countryCode: city.countryCode,
      location: city.location,
      places: placeIds.size,
      level: levelFor(placeIds.size, levels),
    }))
    .sort((a, b) => b.places - a.places || a.name.localeCompare(b.name, "pt-BR"));
}

export type CountrySummary = {
  code: string;
  name: string;
  /** Lugares distintos visitados no país, entre os da aba. */
  places: number;
  /** De 1 a 4 pela faixa dos países; 0 quando o país só tem cidades marcadas em "Já estive". */
  level: number;
};

/**
 * Os países pintados na aba Viagens: os das cidades da aba, com lugar ou só marcadas. A faixa conta
 * os lugares distintos do país que estão na aba, os visitados em viagem: assim, o Brasil de quem mora
 * em Juiz de Fora mostra em Viagens os lugares das viagens, os mesmos que a lista mostra embaixo dele.
 * A área em disputa fica de fora, porque não conta como país. Do país com mais lugares para o com menos.
 */
export function summarizeCountries(
  places: readonly Pick<MyVisitedPlace, "id" | "city">[],
  codesInTab: Iterable<string>,
  names: Readonly<Record<string, string>>,
  levels: readonly number[],
): CountrySummary[] {
  const placeIds = new Map<string, Set<string>>();
  for (const place of places) {
    const ids = placeIds.get(place.city.countryCode) ?? new Set<string>();
    ids.add(place.id);
    placeIds.set(place.city.countryCode, ids);
  }

  return [...new Set(codesInTab)]
    .filter((code) => !isDisputedArea(code))
    .map((code) => {
      const count = placeIds.get(code)?.size ?? 0;
      return { code, name: names[code] ?? code, places: count, level: levelFor(count, levels) };
    })
    .sort((a, b) => b.places - a.places || a.name.localeCompare(b.name, "pt-BR"));
}

export type CountryGroup<M> = {
  code: string;
  name: string;
  /** Vazio na área em disputa, que não é país e não tem faixa. */
  country: CountrySummary | null;
  cities: CitySummary[];
  markedCities: M[];
};

/**
 * A lista da aba Viagens, por país: na ordem dos países (mais lugares primeiro) e, no fim, as áreas
 * em disputa, que não têm faixa.
 */
export function groupByCountry<M extends Pick<MarkedCity, "countryCode">>(
  countries: readonly CountrySummary[],
  cities: readonly CitySummary[],
  markedCities: readonly M[],
  names: Readonly<Record<string, string>>,
): CountryGroup<M>[] {
  const disputed = [...new Set([...cities, ...markedCities].map((city) => city.countryCode).filter(isDisputedArea))]
    .map((code) => ({ code, name: names[code] ?? code, country: null }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return [...countries.map((country) => ({ code: country.code, name: country.name, country })), ...disputed].map(
    (group) => ({
      ...group,
      cities: cities.filter((city) => city.countryCode === group.code),
      markedCities: markedCities.filter((city) => city.countryCode === group.code),
    }),
  );
}

export type MapTab = "home" | "trips";

/**
 * Abas do mapa (seção 7.4): Minha cidade e Viagens. Vale a visita mais
 * recente a cada lugar, gravada com is_resident no momento da visita.
 */
export function placesInTab<T extends Pick<MyVisitedPlace, "isResident">>(places: readonly T[], tab: MapTab): T[] {
  return places.filter((place) => place.isResident === (tab === "home"));
}

/**
 * As cidades de "Já estive" que entram em cada aba. A que já tem lugar registrado fica de fora: ela
 * aparece com a cor da faixa. A cidade onde a pessoa mora vai para Minha cidade; o resto, para Viagens.
 */
export function markedCitiesInTab<T extends Pick<MarkedCity, "id">>(
  markedCities: readonly T[],
  places: readonly Pick<MyVisitedPlace, "city">[],
  homeCityId: string | null,
  tab: MapTab,
): T[] {
  const withPlaces = new Set(places.map((place) => place.city.id));
  return markedCities.filter((city) => !withPlaces.has(city.id) && (city.id === homeCityId) === (tab === "home"));
}

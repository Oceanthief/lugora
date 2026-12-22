/**
 * O perfil de outra pessoa (Fatia 8, Entrega 2; seção 9.3): o que chega de `profile_summary` e
 * `profile_map`, já calculado pelo banco só com as visitas que quem vê pode ver. Sem rede nem banco:
 * coberto por public-profile.test.ts.
 */

import { isDisputedArea } from "./countries";
import { levelFor, type CitySummary, type CountrySummary } from "./map-levels";
import type { LngLat } from "./visited-places";

export type PublicProfile = {
  userId: string;
  name: string;
  username: string;
  /** Só quando a dona ligou "mostrar minha cidade" (seção 9.3). */
  homeCity: { name: string; state: string | null } | null;
  countries: number;
  cities: number;
  places: number;
  visits: number;
  /** Entre as visitas visíveis, as feitas fora da cidade onde a pessoa mora. */
  travelVisits: number;
};

/** Os tipos gerados pelo Supabase não enxergam os nulos de uma função que devolve uma tabela. */
export function toPublicProfile(row: {
  user_id: string;
  name: string;
  username: string;
  home_city_name: string | null;
  home_city_state: string | null;
  countries: number;
  cities: number;
  places: number;
  visits: number;
  travel_visits: number;
}): PublicProfile {
  return {
    userId: row.user_id,
    name: row.name,
    username: row.username,
    homeCity: row.home_city_name ? { name: row.home_city_name, state: row.home_city_state } : null,
    countries: row.countries,
    cities: row.cities,
    places: row.places,
    visits: row.visits,
    travelVisits: row.travel_visits,
  };
}

export type PublicMapCity = {
  id: string;
  name: string;
  state: string | null;
  countryCode: string;
  /** O nome que está no banco; o nome em português é escolhido no servidor. */
  countryName: string;
  location: LngLat;
  /** Lugares distintos com visita visível para quem vê. */
  places: number;
};

export function toPublicMapCity(row: {
  city_id: string;
  name: string;
  state: string | null;
  country_code: string;
  country_name: string;
  latitude: number;
  longitude: number;
  places: number;
}): PublicMapCity {
  return {
    id: row.city_id,
    name: row.name,
    state: row.state,
    countryCode: row.country_code,
    countryName: row.country_name,
    location: [row.longitude, row.latitude],
    places: row.places,
  };
}

/** As cidades do mapa público com a faixa de cor (seção 7.4), da que tem mais lugares para a que tem menos. */
export function summarizePublicCities(cities: readonly PublicMapCity[], levels: readonly number[]): CitySummary[] {
  return cities
    .map((city) => ({
      id: city.id,
      name: city.name,
      state: city.state,
      countryCode: city.countryCode,
      location: city.location,
      places: city.places,
      level: levelFor(city.places, levels),
    }))
    .sort((a, b) => b.places - a.places || a.name.localeCompare(b.name, "pt-BR"));
}

/**
 * Os países pintados no mapa público: cada lugar pertence a uma cidade só, então a soma das cidades
 * é o número de lugares distintos do país. A área em disputa fica de fora (ADR 0016).
 */
export function summarizePublicCountries(
  cities: readonly PublicMapCity[],
  names: Readonly<Record<string, string>>,
  levels: readonly number[],
): CountrySummary[] {
  const places = new Map<string, number>();
  for (const city of cities) {
    if (isDisputedArea(city.countryCode)) continue;
    places.set(city.countryCode, (places.get(city.countryCode) ?? 0) + city.places);
  }
  return [...places.entries()]
    .map(([code, count]) => ({ code, name: names[code] ?? code, places: count, level: levelFor(count, levels) }))
    .sort((a, b) => b.places - a.places || a.name.localeCompare(b.name, "pt-BR"));
}

/** O @ como a pessoa digitou no endereço: sem o @, em minúsculas, e só no formato que o cadastro aceita. */
export function usernameFromRoute(value: string): string | null {
  const username = decodeURIComponent(value).trim().replace(/^@/, "").toLowerCase();
  return /^[a-z0-9_]{3,30}$/.test(username) ? username : null;
}

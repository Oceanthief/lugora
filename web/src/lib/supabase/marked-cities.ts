import "server-only";

import { countryName } from "@/lib/country-name";
import { sortCities, type MarkedCity } from "@/lib/marked-cities";

import { createClient } from "./server";

/**
 * As cidades que quem está logado marcou em "Já estive". O RLS só entrega as da
 * própria pessoa: não há como pedir as de outra.
 */
export async function getMyMarkedCities(): Promise<MarkedCity[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_marked_cities");
  if (error) throw new Error("Não conseguimos carregar as cidades marcadas.", { cause: error });

  return sortCities(
    (data ?? []).map((row) => ({
      id: row.city_id,
      name: row.name,
      state: row.state,
      countryCode: row.country_code,
      countryName: countryName(row.country_code, row.country_name),
      isTerritory: row.is_territory,
      location: [row.longitude, row.latitude],
      visitedYear: row.visited_year,
    })),
  );
}

/** A cidade onde a pessoa mora. É privada: o RLS só entrega a da própria sessão. */
export async function getHomeCityId(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles_private").select("home_city_id").eq("user_id", userId).maybeSingle();
  return data?.home_city_id ?? null;
}

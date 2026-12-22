import "server-only";

import { MIN_VISITS_FOR_TRAVEL_SHARE } from "@/lib/stats";
import { toPublicMapCity, toPublicProfile, type PublicMapCity, type PublicProfile } from "@/lib/public-profile";

import { createClient } from "./server";

/**
 * O perfil de outra pessoa, calculado pelo banco só com as visitas que quem está logado pode ver
 * (seção 9.3). Sem login, sem cadastro concluído ou sem o @, o banco não devolve nada.
 */
export async function getPublicProfile(username: string): Promise<PublicProfile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("profile_summary", { p_username: username });
  if (error) throw new Error("Não conseguimos carregar o perfil.", { cause: error });
  const row = data?.[0];
  return row ? toPublicProfile(row) : null;
}

/** As cidades do mapa público, com os lugares distintos visíveis de cada uma. Nunca os lugares. */
export async function getPublicProfileMap(username: string): Promise<PublicMapCity[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("profile_map", { p_username: username });
  if (error) throw new Error("Não conseguimos carregar o mapa.", { cause: error });
  return (data ?? []).map(toPublicMapCity);
}

/** Visitas mínimas para mostrar o eixo Onde (seção 7.12), de app_parameters. */
export async function getProfileAxisMinVisits(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.from("app_parameters").select("value").eq("key", "profile_axis_min_visits").maybeSingle();
  const value = data?.value;
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : MIN_VISITS_FOR_TRAVEL_SHARE;
}

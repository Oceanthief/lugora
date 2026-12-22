import "server-only";

import { toSaoPauloDate } from "@/lib/format";
import { DEFAULT_CITY_LEVELS, DEFAULT_COUNTRY_LEVELS, isLevelList } from "@/lib/map-levels";
import { DEFAULT_MAX_PHOTOS, DEFAULT_MAX_UPLOAD_MB } from "@/lib/photos";
import { DEFAULT_MAX_OCCASIONS, isVisibility, type Visibility } from "@/lib/visit-draft";
import { toMyVisitedPlace, type MyVisitedPlace } from "@/lib/visited-places";

import { createClient } from "./server";

export type VisitSettings = {
  /** O padrão do perfil (seção 7.5). Lugar sensível nasce "só eu" de todo jeito. */
  defaultVisibility: Visibility;
  maxOccasions: number;
  /** Fotos por visita e o tamanho máximo de cada uma no aparelho, em MB (seção 7.6). */
  maxPhotos: number;
  maxUploadMb: number;
};

export async function getVisitSettings(userId: string): Promise<VisitSettings> {
  const supabase = await createClient();
  const [{ data: profile }, { data: parameters }] = await Promise.all([
    supabase.from("profiles_private").select("default_visibility").eq("user_id", userId).maybeSingle(),
    supabase
      .from("app_parameters")
      .select("key, value")
      .in("key", ["visit_max_tags", "photo_max_per_visit", "photo_max_upload_mb"]),
  ]);
  const parameter = (key: string, fallback: number) => {
    const value = parameters?.find((row) => row.key === key)?.value;
    return typeof value === "number" && value > 0 ? value : fallback;
  };
  return {
    defaultVisibility: isVisibility(profile?.default_visibility) ? profile.default_visibility : "public",
    maxOccasions: parameter("visit_max_tags", DEFAULT_MAX_OCCASIONS),
    maxPhotos: parameter("photo_max_per_visit", DEFAULT_MAX_PHOTOS),
    maxUploadMb: parameter("photo_max_upload_mb", DEFAULT_MAX_UPLOAD_MB),
  };
}

/**
 * Os lugares do mapa de quem está logado. A função do banco só devolve as
 * visitas da própria sessão: não há como pedir o mapa de outra pessoa.
 */
export async function getMyVisitedPlaces(): Promise<MyVisitedPlace[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_visited_places");
  if (error) throw new Error("Não conseguimos carregar as visitas.", { cause: error });
  return (data ?? []).map(toMyVisitedPlace);
}

/** As faixas de cor do mapa (seção 7.4), das cidades e dos países, de app_parameters. */
export async function getMapLevels(): Promise<{ city: readonly number[]; country: readonly number[] }> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_parameters")
    .select("key, value")
    .in("key", ["map_city_levels", "map_country_levels"]);
  const city = data?.find((row) => row.key === "map_city_levels")?.value;
  const country = data?.find((row) => row.key === "map_country_levels")?.value;
  return {
    city: isLevelList(city) ? city : DEFAULT_CITY_LEVELS,
    country: isLevelList(country) ? country : DEFAULT_COUNTRY_LEVELS,
  };
}

/**
 * A viagem aberta de quem está logado, se houver. O RLS só entrega as viagens
 * da própria pessoa. Devolve só a data em que ela acaba sozinha, nunca a hora.
 */
export async function getOpenTrip(): Promise<{ id: string; closesOn: string } | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("trips")
    .select("id, closes_at")
    .gt("closes_at", new Date().toISOString())
    .order("closes_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { id: data.id, closesOn: toSaoPauloDate(data.closes_at) } : null;
}

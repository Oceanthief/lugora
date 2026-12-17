"use server";

import { refresh } from "next/cache";

import { countryName } from "@/lib/country-name";
import { toSaoPauloDate } from "@/lib/format";
import { isVisitedYear, type WorldCity } from "@/lib/marked-cities";
import { CITY_SEARCH_MIN_LENGTH } from "@/lib/signup";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/session";
import { signedUpUser } from "@/lib/supabase/signed-up-user";
import { UNIQUE_VIOLATION } from "@/lib/supabase/want-to-go";
import { isUuid } from "@/lib/visit-draft";

export type WorldCitySearchResult = { cities: WorldCity[]; failed: boolean; sessionChanged?: boolean };

/** Busca uma cidade no mundo inteiro, pelo nome em português ou no nome local. */
export async function searchWorldCities(query: unknown, screenUserId: string): Promise<WorldCitySearchResult> {
  if (typeof query !== "string" || query.trim().length < CITY_SEARCH_MIN_LENGTH) return { cities: [], failed: false };
  const user = await getCurrentUser();
  if (!user || user.id !== screenUserId) return { cities: [], failed: true, sessionChanged: true };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_world_cities", { p_query: query });
  return {
    cities: (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      state: row.state,
      countryName: countryName(row.country_code, row.country_name),
    })),
    failed: Boolean(error),
  };
}

export type MarkedCityResult = { ok: true } | { ok: false; failed?: boolean; sessionChanged?: boolean };

/** "Já estive" nesta cidade. O dono da marcação é sempre quem está logado: o banco preenche sozinho. */
export async function markCity(cityId: unknown, screenUserId: string): Promise<MarkedCityResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(cityId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { error } = await supabase.from("marked_cities").insert({ city_id: cityId });
  // Marcar de novo (dois toques, duas abas) não é erro: a cidade já está marcada.
  if (error && error.code !== UNIQUE_VIOLATION) return { ok: false, failed: true };

  refresh();
  return { ok: true };
}

/** Tira a marcação. O RLS só deixa apagar a própria. */
export async function unmarkCity(cityId: unknown, screenUserId: string): Promise<MarkedCityResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(cityId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { error } = await supabase.from("marked_cities").delete().eq("city_id", cityId);
  if (error) return { ok: false, failed: true };

  refresh();
  return { ok: true };
}

/** O ano é opcional; `null` apaga. O RLS só deixa mudar a própria marcação. */
export async function setCityYear(cityId: unknown, year: unknown, screenUserId: string): Promise<MarkedCityResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  const currentYear = Number(toSaoPauloDate(new Date()).slice(0, 4));
  if (!isUuid(cityId) || !isVisitedYear(year, currentYear)) return { ok: false, failed: true };

  const supabase = await createClient();
  // Só a contagem: pedir a linha de volta traria também o user_id, que não sai pela API.
  const { count, error } = await supabase
    .from("marked_cities")
    .update({ visited_year: year }, { count: "exact" })
    .eq("city_id", cityId);
  // Nenhuma linha: a cidade foi desmarcada em outra aba.
  if (error || count === 0) return { ok: false, failed: true };

  refresh();
  return { ok: true };
}

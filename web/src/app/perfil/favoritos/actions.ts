"use server";

import { refresh } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { signedUpUser } from "@/lib/supabase/signed-up-user";
import { isUuid } from "@/lib/visit-draft";

export type SaveFavoritesResult = { ok: true } | { ok: false; failed?: boolean; sessionChanged?: boolean };

/**
 * Troca os favoritos pela lista escolhida, na ordem. O banco confere o limite, as repetições e se a
 * pessoa visitou cada lugar; a função roda com a sessão dela, então só mexe nos favoritos dela.
 */
export async function saveFavorites(placeIds: readonly string[], screenUserId: string): Promise<SaveFavoritesResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!Array.isArray(placeIds) || !placeIds.every(isUuid)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_favorite_places", { p_place_ids: [...placeIds] });
  if (error) return { ok: false, failed: true };
  // O perfil, vivo na memória, mostra os favoritos novos e a capa.
  refresh();
  return { ok: true };
}

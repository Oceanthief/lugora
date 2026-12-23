"use server";

import { latestPlacePhoto } from "@/lib/complete-later";
import type { StoredPhoto } from "@/lib/photos";
import { withSignedUrls } from "@/lib/supabase/photos";
import { createClient } from "@/lib/supabase/server";
import { signedUpUser } from "@/lib/supabase/signed-up-user";
import { isUuid } from "@/lib/visit-draft";

export type PlacePhotoResult =
  | { ok: true; photo: StoredPhoto | null }
  | { ok: false; failed?: boolean; sessionChanged?: boolean };

/**
 * A foto do cartão do lugar no mapa: a mais recente das próprias visitas. Só é pedida quando o cartão
 * abre, para o mapa não carregar todas as fotos de uma vez e o link temporário não vencer com o mapa
 * aberto. O RLS só entrega as fotos da própria pessoa.
 */
export async function getPlacePhoto(placeId: string, screenUserId: string): Promise<PlacePhotoResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(placeId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("visits")
    .select("id, visited_on, photos(id, path, thumbnail_path, width, height, alt_text, position)")
    .eq("user_id", session.user.id)
    .eq("place_id", placeId);
  if (error) return { ok: false, failed: true };

  const photo = latestPlacePhoto(
    (data ?? []).map((visit) => ({ id: visit.id, visitedOn: visit.visited_on, photos: visit.photos })),
  );
  if (!photo) return { ok: true, photo: null };
  try {
    const [stored] = await withSignedUrls(supabase, [photo]);
    return stored ? { ok: true, photo: stored } : { ok: false, failed: true };
  } catch {
    return { ok: false, failed: true };
  }
}

/**
 * "Abriu o mapa" (seção 12). O banco decide se o evento fica ligado à pessoa (consentimento de
 * análises) e recusa qualquer outro nome. Erro aqui não atrapalha a tela: métrica é secundária.
 */
export async function trackMapViewed(screenUserId: string): Promise<void> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return;
  const supabase = await createClient();
  await supabase.rpc("track_event", { p_name: "map_viewed" });
}

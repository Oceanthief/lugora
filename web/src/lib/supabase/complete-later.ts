import "server-only";

import { placesToComplete, type CityToComplete, type VisitRef } from "@/lib/complete-later";
import { isVisibility } from "@/lib/visit-draft";
import type { MyVisitedPlace } from "@/lib/visited-places";

import { createClient } from "./server";

/**
 * Os lugares de quem está logado que ainda não têm foto, por cidade. Recebe os lugares já carregados
 * (`getMyVisitedPlaces`) para o perfil não pedir duas vezes. O RLS só entrega as fotos da própria
 * pessoa; as visitas são filtradas pelo id dela, porque o RLS também deixa ler visitas de outros.
 */
export async function getPlacesToComplete(
  userId: string,
  places: readonly MyVisitedPlace[],
): Promise<CityToComplete[]> {
  if (places.length === 0) return [];
  const supabase = await createClient();
  const [visits, photos] = await Promise.all([
    supabase.from("visits").select("id, place_id, visited_on, visibility").eq("user_id", userId),
    // A coluna user_id das fotos não sai pela API; o RLS já só entrega as da própria pessoa.
    supabase.from("photos").select("visit_id"),
  ]);
  if (visits.error || photos.error) {
    throw new Error("Não conseguimos ver os lugares sem foto.", { cause: visits.error ?? photos.error });
  }

  const refs: VisitRef[] = (visits.data ?? []).flatMap((row) =>
    isVisibility(row.visibility)
      ? [{ id: row.id, placeId: row.place_id, visitedOn: row.visited_on, visibility: row.visibility }]
      : [],
  );
  return placesToComplete(places, refs, new Set((photos.data ?? []).map((row) => row.visit_id)));
}

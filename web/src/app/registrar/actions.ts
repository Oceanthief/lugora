"use server";

import { refresh } from "next/cache";

import {
  DEFAULT_FLAG_MIN_VISITS,
  isPlaceFlagKind,
  placeFlagErrorFromDatabase,
  placeFlagOutcome,
  validatePlaceFlag,
  type PlaceFlagError,
  type PlaceFlagOutcome,
} from "@/lib/place-flags";
import { isValidPosition, PLACE_SEARCH_MIN_LENGTH, toPlaceResult, type PlaceResult, type Position } from "@/lib/places";
import { PHOTOS_BUCKET } from "@/lib/supabase/photos";
import { createClient } from "@/lib/supabase/server";
import { signedUpUser } from "@/lib/supabase/signed-up-user";
import { getOpenTrip, getVisitSettings } from "@/lib/supabase/visits";
import {
  isUuid,
  isVisibility,
  parseVisitDraft,
  validateVisitDraft,
  visitErrorsFromDatabase,
  type Visibility,
  type VisitDraftErrors,
} from "@/lib/visit-draft";

export type PlaceSearchResult = { places: PlaceResult[]; failed: boolean; sessionChanged?: boolean };

/**
 * A posição vai no corpo do pedido, nunca na URL, e só serve para calcular a
 * distância: nada guarda onde a pessoa estava (seção 9.1). A função do banco
 * confere o consentimento e ignora a posição de quem não deu.
 */
export async function searchPlaces(
  query: string,
  position: Position | null,
  screenUserId: string,
): Promise<PlaceSearchResult> {
  if (query.trim().length < PLACE_SEARCH_MIN_LENGTH) return { places: [], failed: false };

  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { places: [], failed: true, ...session };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_places", {
    p_query: query,
    ...(position && isValidPosition(position)
      ? { p_latitude: position.latitude, p_longitude: position.longitude }
      : {}),
  });
  return { places: (data ?? []).map(toPlaceResult), failed: Boolean(error) };
}

/**
 * "Perto de você": com o GPS ligado e nada digitado. Mesmas regras da distância
 * na busca: a posição vai no corpo do pedido, ninguém a guarda, e o banco só
 * responde para quem deu o consentimento. O raio e a quantidade ficam no banco.
 */
export async function nearbyPlaces(position: Position, screenUserId: string): Promise<PlaceSearchResult> {
  // Toda Server Action recebe qualquer coisa: a posição pode nem ser um objeto.
  if (typeof position !== "object" || position === null || !isValidPosition(position)) {
    return { places: [], failed: true };
  }

  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { places: [], failed: true, ...session };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("nearby_places", {
    p_latitude: position.latitude,
    p_longitude: position.longitude,
  });
  return { places: (data ?? []).map(toPlaceResult), failed: Boolean(error) };
}

/**
 * "Você quis dizer…?" (D4): os lugares de nome parecido em volta do ponto
 * marcado para o lugar novo. É a posição do lugar, não a da pessoa.
 */
export async function similarPlaces(
  name: string,
  position: Position,
  screenUserId: string,
): Promise<PlaceSearchResult> {
  if (typeof name !== "string" || typeof position !== "object" || position === null || !isValidPosition(position)) {
    return { places: [], failed: true };
  }

  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { places: [], failed: true, ...session };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("similar_places", {
    p_name: name,
    p_latitude: position.latitude,
    p_longitude: position.longitude,
  });
  return { places: (data ?? []).map(toPlaceResult), failed: Boolean(error) };
}

export type SavedVisit = {
  id: string;
  visibility: Visibility;
  /** AAAA-MM-DD: o dia em que a visita aparece para os outros. Nunca a hora. */
  publishOn: string;
  /** Visita fora da cidade de residência: aparece quando a viagem acaba. */
  tripId: string | null;
  /** Só quando a visita criou o lugar. */
  newPlace: { name: string; isVerified: boolean } | null;
};

export type SaveVisitResult =
  | { ok: true; visit: SavedVisit }
  | { ok: false; errors: VisitDraftErrors; failed?: boolean; sessionChanged?: boolean };

export async function saveVisit(input: unknown, screenUserId: string): Promise<SaveVisitResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, errors: {}, ...session };

  const draft = parseVisitDraft(input);
  if (!draft || draft.rating === null) return { ok: false, errors: {}, failed: true };

  const { maxOccasions } = await getVisitSettings(session.user.id);
  // O servidor não sabe o fuso do aparelho. A data futura fica com o banco,
  // que aceita até o "hoje" do fuso mais adiantado do mundo.
  const errors = validateVisitDraft(draft, "9999-12-31", maxOccasions);
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const supabase = await createClient();
  const visit = {
    p_visited_on: draft.visitedOn,
    p_rating: draft.rating,
    p_tag_ids: [...draft.occasions],
    // Sem escolha, o banco aplica o padrão: lugar sensível nasce "só eu".
    ...(draft.visibility ? { p_visibility: draft.visibility } : {}),
  };
  const { newPlace } = draft;
  // O lugar novo e a visita entram juntos: se um falha, o outro também não fica.
  const { data, error } = newPlace
    ? await supabase.rpc("create_visit_at_new_place", {
        ...visit,
        p_name: newPlace.name,
        p_category: newPlace.category,
        p_latitude: newPlace.position.latitude,
        p_longitude: newPlace.position.longitude,
        ...(newPlace.device
          ? { p_device_latitude: newPlace.device.latitude, p_device_longitude: newPlace.device.longitude }
          : {}),
      })
    : await supabase.rpc("create_visit", { ...visit, p_place_id: draft.placeId });

  const row = data?.[0];
  if (error || !row || !isVisibility(row.visibility)) {
    const fieldErrors = visitErrorsFromDatabase(error?.message);
    return fieldErrors ? { ok: false, errors: fieldErrors } : { ok: false, errors: {}, failed: true };
  }

  // As duas funções devolvem a visita; só a do lugar novo traz também o lugar.
  const created = newPlace ? (row as typeof row & { place_id: string; is_verified: boolean }) : null;

  // A API não diz se a visita entrou numa viagem (is_resident e trip_id não saem). A regra é a do
  // banco: fora da cidade de residência, ela entra na viagem aberta.
  const [{ data: place }, { data: home }, openTrip] = await Promise.all([
    supabase.from("places").select("city_id").eq("id", created?.place_id ?? draft.placeId).maybeSingle(),
    supabase.from("profiles_private").select("home_city_id").eq("user_id", session.user.id).maybeSingle(),
    getOpenTrip(),
  ]);
  const away = place !== null && home !== null && place.city_id !== home.home_city_id;

  // Os números do perfil e o mapa mudaram.
  refresh();

  return {
    ok: true,
    visit: {
      id: row.id,
      visibility: row.visibility,
      publishOn: row.publish_on,
      tripId: away ? (openTrip?.id ?? null) : null,
      newPlace: newPlace && created ? { name: newPlace.name, isVerified: created.is_verified } : null,
    },
  };
}

export type PublishResult =
  | { ok: true; publishOn: string }
  | { ok: false; failed?: boolean; sessionChanged?: boolean };

/** "Publicar agora" (seção 7.5). O banco só deixa antecipar a própria visita. */
export async function publishVisitNow(visitId: string, screenUserId: string): Promise<PublishResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(visitId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("publish_visit_now", { p_visit_id: visitId });
  if (error || typeof data !== "string") return { ok: false, failed: true };

  refresh();
  return { ok: true, publishOn: data };
}

export type FlagPlaceResult =
  | { ok: true; outcome: PlaceFlagOutcome }
  | { ok: false; error: "notEnoughVisits"; minVisits: number; sessionChanged?: undefined }
  | { ok: false; error?: Exclude<PlaceFlagError, "notEnoughVisits">; failed?: boolean; sessionChanged?: boolean };

/** "Informar problema" (D2 e D3). Quem conta os avisos e muda o lugar é o banco. */
export async function flagPlace(
  placeId: unknown,
  kind: unknown,
  category: unknown,
  screenUserId: string,
): Promise<FlagPlaceResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };

  const invalid = validatePlaceFlag(kind, category);
  if (invalid) return { ok: false, error: invalid };
  if (!isUuid(placeId) || !isPlaceFlagKind(kind)) return { ok: false, failed: true };
  const suggested = kind === "wrong_category" ? (category as string) : null;

  const supabase = await createClient();
  const { error } = await supabase.rpc("flag_place", {
    p_place_id: placeId,
    p_kind: kind,
    ...(suggested ? { p_suggested_category: suggested } : {}),
  });
  if (error) {
    const known = placeFlagErrorFromDatabase(error.message);
    if (known !== "notEnoughVisits") return known ? { ok: false, error: known } : { ok: false, failed: true };

    const { data } = await supabase.from("app_parameters").select("value").eq("key", "place_flag_min_visits").maybeSingle();
    return { ok: false, error: known, minVisits: typeof data?.value === "number" ? data.value : DEFAULT_FLAG_MIN_VISITS };
  }

  // O que todo mundo vê do lugar: se ele fechou ou se a categoria mudou.
  const { data: place } = await supabase
    .from("places")
    .select("status, category, category_override")
    .eq("id", placeId)
    .maybeSingle();

  refresh();
  return {
    ok: true,
    outcome: placeFlagOutcome(
      place ? { status: place.status, category: place.category_override ?? place.category } : null,
      kind,
      suggested,
    ),
  };
}

export type CloseTripResult = { ok: true } | { ok: false; failed?: boolean; sessionChanged?: boolean };

/** "Encerrar viagem": as visitas dela aparecem agora. O banco só deixa encerrar a própria. */
export async function closeTrip(tripId: string, screenUserId: string): Promise<CloseTripResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(tripId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { error } = await supabase.rpc("close_trip", { p_trip_id: tripId });
  if (error) return { ok: false, failed: true };

  refresh();
  return { ok: true };
}

export type RemovePhotoResult = { ok: true } | { ok: false; failed?: boolean; sessionChanged?: boolean };

/**
 * "Tirar a foto": sai do Storage e do cadastro. O banco só deixa tirar a própria e só tira o cadastro
 * depois que os arquivos saíram; assim, o limite de fotos por visita vale também para o espaço.
 */
export async function removePhoto(photoId: string, screenUserId: string): Promise<RemovePhotoResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(photoId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { data: photo } = await supabase.from("photos").select("path, thumbnail_path").eq("id", photoId).maybeSingle();
  if (!photo) return { ok: false, failed: true };

  const { error: storageError } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .remove([photo.path, photo.thumbnail_path]);
  if (storageError) return { ok: false, failed: true };

  const { error } = await supabase.from("photos").delete().eq("id", photoId);
  return error ? { ok: false, failed: true } : { ok: true };
}

/**
 * Criar um lugar que não existe na base (D4 e D6), sem rede nem banco: coberto
 * por new-place.test.ts. O banco confere tudo de novo em
 * create_visit_at_new_place.
 */

import { isNewPlaceCategory, type PlaceCategory } from "./categories";
import { isValidPosition, type Position } from "./places";

/** O mesmo limite do banco. */
export const NEW_PLACE_NAME_MAX_LENGTH = 100;

/** De mais longe que isto, o ponto marcado erra por quarteirões. */
export const NEW_PLACE_MIN_ZOOM = 14.5;

/**
 * Acima desta margem de erro (em metros), a posição do aparelho não prova que
 * a pessoa está no lugar. É o mesmo raio da verificação no banco (D6).
 */
const MAX_DEVICE_ACCURACY_METERS = 100;

/** A posição do aparelho, com a margem de erro que o navegador informa. */
export type DevicePosition = Position & { accuracy: number };

/** Um lugar novo, pronto para ser criado junto com a visita. */
export type NewPlace = {
  name: string;
  category: PlaceCategory;
  /** Onde o lugar fica: fica guardado e aparece para todo mundo. */
  position: Position;
  /** Onde a pessoa está, só para verificar o lugar na hora. Ninguém guarda (seção 9.1). */
  device: Position | null;
};

export type NewPlaceError = "nameRequired" | "nameInvalid" | "categoryRequired" | "positionRequired" | "zoomRequired";

export type NewPlaceErrors = { name?: NewPlaceError; category?: NewPlaceError; position?: NewPlaceError };

/** Espaços repetidos e das pontas saem, como no banco. */
export function cleanPlaceName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

// Caracteres de controle e os invisíveis que escondem ou invertem o texto.
const HIDDEN_CHARACTERS = /[\p{Cc}\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/u;

function nameError(name: string): NewPlaceError | undefined {
  const cleaned = cleanPlaceName(name);
  if (!cleaned) return "nameRequired";
  const letters = cleaned.normalize("NFD").replace(/[^a-z0-9]/gi, "");
  if (letters.length < 2 || cleaned.length > NEW_PLACE_NAME_MAX_LENGTH || HIDDEN_CHARACTERS.test(cleaned)) {
    return "nameInvalid";
  }
  return undefined;
}

/** O que a tela confere antes de procurar lugares parecidos. `view` é null enquanto a pessoa não marcou o ponto. */
export function validateNewPlace(
  name: string,
  category: string,
  view: { zoom: number } | null,
): NewPlaceErrors {
  const errors: NewPlaceErrors = {};
  const wrongName = nameError(name);
  if (wrongName) errors.name = wrongName;
  if (!isNewPlaceCategory(category)) errors.category = "categoryRequired";
  if (!view) errors.position = "positionRequired";
  else if (view.zoom < NEW_PLACE_MIN_ZOOM) errors.position = "zoomRequired";
  return errors;
}

/** Uma posição imprecisa (a do computador, por exemplo) não verifica o lugar. */
export function verifiablePosition(device: DevicePosition | null): Position | null {
  if (!device || !(device.accuracy <= MAX_DEVICE_ACCURACY_METERS)) return null;
  return { latitude: device.latitude, longitude: device.longitude };
}

function parsePosition(input: unknown): Position | null {
  if (typeof input !== "object" || input === null) return null;
  const { latitude, longitude } = input as Record<string, unknown>;
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  const position = { latitude, longitude };
  return isValidPosition(position) ? position : null;
}

/** A Server Action recebe qualquer coisa pela rede: devolve o lugar só se cada campo estiver certo. */
export function parseNewPlace(input: unknown): NewPlace | null {
  if (typeof input !== "object" || input === null) return null;
  const raw = input as Record<string, unknown>;

  if (typeof raw.name !== "string" || nameError(raw.name)) return null;
  if (!isNewPlaceCategory(raw.category)) return null;
  const position = parsePosition(raw.position);
  if (!position) return null;
  const device = raw.device === null ? null : parsePosition(raw.device);
  if (raw.device !== null && !device) return null;

  return { name: cleanPlaceName(raw.name), category: raw.category, position, device };
}

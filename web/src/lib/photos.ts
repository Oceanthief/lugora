/**
 * Fotos das visitas (seção 7.6, Fatia 7): as regras que valem no navegador e no servidor.
 *
 * O caminho de uma foto (ADR 0017): o navegador lê a data e o GPS só para sugerir e reduz a foto,
 * porque a Vercel recusa pedidos acima de 4,5 MB. O servidor recodifica em WebP, sem nenhum metadado,
 * e salva com a sessão da pessoa. A foto original nunca é guardada.
 */

import { isValidPosition, type Position } from "./places";

/** Até 3 por visita e até 10 MB cada, de app_parameters; estes são só os padrões, se o parâmetro não chegar. */
export const DEFAULT_MAX_PHOTOS = 3;
export const DEFAULT_MAX_UPLOAD_MB = 10;

/** O que o app aceita. O iPhone converte o formato dele (HEIC) em JPEG ao entregar a foto ao navegador. */
export const PHOTO_ACCEPTED_TYPES: readonly string[] = ["image/jpeg", "image/png", "image/webp"];

/** O navegador reduz a foto até este lado maior antes de enviar. */
export const UPLOAD_MAX_SIDE = 2048;
/** O maior envio que o servidor aceita, abaixo do limite de 4,5 MB da Vercel. */
export const UPLOAD_MAX_BYTES = 4 * 1024 * 1024;

/** O que fica salvo: WebP com até 1600 px no lado maior, e a miniatura quadrada. */
export const PHOTO_MAX_SIDE = 1600;
export const THUMBNAIL_SIZE = 320;

/** O mesmo limite do banco (photos.alt_text). */
export const ALT_TEXT_MAX_LENGTH = 250;

/** Quanto tempo vale o link de uma foto: a pasta é privada, e o link é criado a cada página. */
export const SIGNED_URL_SECONDS = 60 * 60;

export type PhotoFileError = "photoType" | "photoTooBig";

/** Confere a foto escolhida antes de ler ou reduzir: o tipo e o tamanho no aparelho. */
export function validatePhotoFile(file: { type: string; size: number }, maxUploadMb: number): PhotoFileError | null {
  if (!PHOTO_ACCEPTED_TYPES.includes(file.type)) return "photoType";
  if (file.size > maxUploadMb * 1024 * 1024) return "photoTooBig";
  return null;
}

/** O que a foto sugere para a visita. Nada disso é guardado. */
export type PhotoHints = { visitedOn: string | null; position: Position | null };

export const NO_HINTS: PhotoHints = { visitedOn: null, position: null };

/** O pedaço do resultado do exifreader (`expanded: true`) que o app usa. */
export type ExifTags = {
  exif?: { DateTimeOriginal?: { description?: unknown } };
  gps?: { Latitude?: unknown; Longitude?: unknown };
};

/**
 * "2026:11:20 15:30:00" vira "2026-11-20". Só a data: a hora fica de fora, como em toda visita. A
 * câmera grava a hora local, sem fuso, então o dia é o do lugar da foto.
 */
export function exifDateToISODate(value: unknown, today: string): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4}):(\d{2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  const [, year, month, day] = match;
  const iso = `${year}-${month}-${day}`;
  // Confere se o dia existe: "2026:02:30" não vale.
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return null;
  // Datas AAAA-MM-DD podem ser comparadas como texto. O relógio da câmera pode estar errado.
  if (iso < "1900-01-01" || iso > today) return null;
  return iso;
}

/** A posição da foto. Algumas câmeras gravam 0, 0 quando não acharam o GPS: isso não vale. */
export function exifPosition(gps: ExifTags["gps"]): Position | null {
  const latitude = gps?.Latitude;
  const longitude = gps?.Longitude;
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  const position = { latitude, longitude };
  if (!isValidPosition(position) || (latitude === 0 && longitude === 0)) return null;
  return position;
}

export function photoHintsFromTags(tags: ExifTags, today: string): PhotoHints {
  return {
    visitedOn: exifDateToISODate(tags.exif?.DateTimeOriginal?.description, today),
    position: exifPosition(tags.gps),
  };
}

/** A foto já salva, com os links temporários para mostrar. */
export type StoredPhoto = {
  id: string;
  url: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  altText: string | null;
};

export type PhotoUploadError =
  | "photoInvalid"
  | "photoTooBig"
  | "altTextTooLong"
  | "tooManyPhotos"
  | "visitNotFound"
  | "failed";

export type UploadPhotoResult =
  | { ok: true; photo: StoredPhoto }
  | { ok: false; error: PhotoUploadError; sessionChanged?: boolean };

/** O erro do banco ao cadastrar a foto, na linguagem da tela. */
export function photoErrorFromDatabase(error: { code?: string; message?: string } | null): PhotoUploadError {
  if (!error) return "failed";
  if (error.message?.includes("too_many_photos")) return "tooManyPhotos";
  // 42501: a visita não é da pessoa (ou não existe).
  if (error.code === "42501") return "visitNotFound";
  return "failed";
}

/** O texto alternativo como o banco guarda: sem espaços nas pontas, e vazio vira nada. */
export function normalizeAltText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/** Conta como o banco (char_length): um emoji é uma letra, não duas. */
export function altTextLength(value: string): number {
  return [...value].length;
}

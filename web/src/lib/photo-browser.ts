/**
 * A foto no navegador (seção 7.6, ADR 0017): lê a data e o GPS só para sugerir, reduz a foto e a
 * envia ao servidor. Ao redesenhar a foto, o navegador já deixa os metadados para trás; o servidor
 * recodifica de novo e confere, então a regra não depende do aparelho.
 */

import {
  NO_HINTS,
  photoHintsFromTags,
  UPLOAD_MAX_BYTES,
  UPLOAD_MAX_SIDE,
  validatePhotoFile,
  type ExifTags,
  type PhotoFileError,
  type PhotoHints,
  type UploadPhotoResult,
} from "./photos";

/** O EXIF fica no começo do JPEG: não precisa ler a foto inteira. */
const EXIF_READ_BYTES = 256 * 1024;

export type PreparedPhoto = { blob: Blob; hints: PhotoHints };

export type PreparePhotoError = PhotoFileError | "photoUnreadable";

/** Lê a data e o GPS. Qualquer problema vira "sem sugestão": a foto continua valendo. */
export async function readPhotoHints(file: Blob, today: string): Promise<PhotoHints> {
  try {
    // Carregado só quando a pessoa escolhe uma foto: quem não usa fotos não baixa a biblioteca.
    const { default: ExifReader } = await import("exifreader");
    const tags = ExifReader.load(await file.slice(0, EXIF_READ_BYTES).arrayBuffer(), { expanded: true });
    return photoHintsFromTags(tags as ExifTags, today);
  } catch {
    return NO_HINTS;
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/** Reduz a foto até 2048 px no lado maior, em JPEG: cabe no limite de envio da Vercel. */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  // O navegador aplica a orientação da câmera ao abrir a foto.
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, UPLOAD_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Sem canvas.");
    // O JPEG não tem transparência: um PNG transparente ganha fundo branco, não preto.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.85, 0.7, 0.5]) {
      const blob = await toBlob(canvas, quality);
      if (blob && blob.size <= UPLOAD_MAX_BYTES) return blob;
    }
    throw new Error("A foto não coube no limite de envio.");
  } finally {
    bitmap.close();
  }
}

/** Confere, lê as sugestões e reduz. */
export async function preparePhoto(
  file: File,
  today: string,
  maxUploadMb: number,
): Promise<{ ok: true; photo: PreparedPhoto } | { ok: false; error: PreparePhotoError }> {
  const invalid = validatePhotoFile(file, maxUploadMb);
  if (invalid) return { ok: false, error: invalid };
  try {
    const [hints, blob] = await Promise.all([readPhotoHints(file, today), shrinkPhoto(file)]);
    return { ok: true, photo: { blob, hints } };
  } catch {
    return { ok: false, error: "photoUnreadable" };
  }
}

/** Envia uma foto para a visita já salva. */
export async function uploadPhoto({
  visitId,
  blob,
  altText,
  showInGallery,
  userId,
}: {
  visitId: string;
  blob: Blob;
  altText: string;
  showInGallery: boolean;
  userId: string;
}): Promise<UploadPhotoResult> {
  const form = new FormData();
  form.set("visitId", visitId);
  form.set("screenUserId", userId);
  form.set("altText", altText);
  form.set("showInGallery", String(showInGallery));
  form.set("photo", blob, "foto.jpg");
  try {
    const response = await fetch("/api/fotos", { method: "POST", body: form });
    const result = (await response.json()) as UploadPhotoResult;
    return typeof result === "object" && result !== null && "ok" in result ? result : { ok: false, error: "failed" };
  } catch {
    return { ok: false, error: "failed" };
  }
}

import "server-only";

import sharp, { type Metadata } from "sharp";

import { PHOTO_MAX_SIDE, THUMBNAIL_SIZE } from "./photos";

/**
 * A foto que vai para o Storage (seção 7.6): recodificada em WebP, com a orientação da câmera já
 * aplicada e sem nenhum metadado. O sharp só copia EXIF, GPS, XMP ou o perfil de cor se alguém pedir
 * (keepMetadata, withMetadata), e aqui ninguém pede. Mesmo assim, o resultado é conferido antes de
 * sair daqui: se sobrar algo, a foto não é salva.
 */

export type ProcessedPhoto = { photo: Buffer; thumbnail: Buffer; width: number; height: number };

/** A foto não é uma imagem que o app aceita, ou não abre. */
export class InvalidPhotoError extends Error {
  constructor() {
    super("invalid_photo");
  }
}

const READABLE_FORMATS = new Set(["jpeg", "png", "webp"]);

/** Uma foto de 40 megapixels já é rara no celular; acima disso, recusa antes de abrir tudo na memória. */
const MAX_INPUT_PIXELS = 40_000_000;

const PHOTO_QUALITY = 75;
const THUMBNAIL_QUALITY = 70;

/** Os metadados que não podem sobrar no arquivo salvo. */
export function leftoverMetadata(metadata: Metadata): string[] {
  return (["exif", "xmp", "iptc", "icc", "tifftagPhotoshop", "comments"] as const).filter(
    (field) => metadata[field] !== undefined,
  );
}

function open(input: Buffer) {
  // rotate() sem argumento aplica a orientação da câmera antes de o EXIF sumir.
  return sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" }).rotate();
}

export async function processPhoto(input: Buffer): Promise<ProcessedPhoto> {
  let format: string | undefined;
  try {
    ({ format } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata());
  } catch {
    throw new InvalidPhotoError();
  }
  if (!format || !READABLE_FORMATS.has(format)) throw new InvalidPhotoError();

  let result: ProcessedPhoto;
  try {
    const [{ data: photo, info }, thumbnail] = await Promise.all([
      open(input)
        .resize({ width: PHOTO_MAX_SIDE, height: PHOTO_MAX_SIDE, fit: "inside", withoutEnlargement: true })
        .webp({ quality: PHOTO_QUALITY })
        .toBuffer({ resolveWithObject: true }),
      open(input).resize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, { fit: "cover" }).webp({ quality: THUMBNAIL_QUALITY }).toBuffer(),
    ]);
    result = { photo, thumbnail, width: info.width, height: info.height };
  } catch {
    throw new InvalidPhotoError();
  }

  for (const output of [result.photo, result.thumbnail]) {
    const metadata = await sharp(output).metadata();
    if (metadata.format !== "webp" || leftoverMetadata(metadata).length > 0) {
      throw new Error("A foto recodificada ainda tem metadados.");
    }
  }
  return result;
}

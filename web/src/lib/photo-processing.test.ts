import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import ExifReader from "exifreader";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { InvalidPhotoError, leftoverMetadata, processPhoto } from "./photo-processing";
import { PHOTO_MAX_SIDE, THUMBNAIL_SIZE } from "./photos";

// A foto de exemplo: sintética, com a data e o GPS que um celular grava (scripts/gerar-foto-de-teste.mjs).
const withGps = readFileSync(fileURLToPath(new URL("../../test/fixtures/foto-com-gps.jpg", import.meta.url)));

describe("a foto de exemplo", () => {
  it("tem GPS e data nos metadados, como a de um celular", async () => {
    const tags = ExifReader.load(withGps, { expanded: true });
    expect(tags.gps?.Latitude).toBeCloseTo(-21.7625, 4);
    expect(tags.gps?.Longitude).toBeCloseTo(-43.3503, 4);
    expect(tags.exif?.DateTimeOriginal?.description).toBe("2026:11:20 15:30:00");
    expect(leftoverMetadata(await sharp(withGps).metadata())).toContain("exif");
  });
});

// Teste de aceitação 8 (seção 9.5): o arquivo salvo não tem nenhum metadado.
describe("processPhoto", () => {
  it("grava WebP sem nenhum metadado, a foto e a miniatura", async () => {
    const result = await processPhoto(withGps);

    for (const output of [result.photo, result.thumbnail]) {
      const metadata = await sharp(output).metadata();
      expect(metadata.format).toBe("webp");
      expect(leftoverMetadata(metadata)).toEqual([]);
      // Nem o exifreader acha GPS ou data.
      const tags = ExifReader.load(output, { expanded: true });
      expect(tags.gps).toBeUndefined();
      expect(tags.exif).toBeUndefined();
    }
  });

  it("tira também o XMP e o perfil de cor", async () => {
    const input = await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 10, g: 20, b: 30 } } })
      .withExif({ IFD0: { Copyright: "Teste" } })
      .withXmp('<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/></x:xmpmeta>')
      .withIccProfile("p3")
      .jpeg()
      .toBuffer();
    expect(leftoverMetadata(await sharp(input).metadata())).toEqual(expect.arrayContaining(["exif", "xmp", "icc"]));

    const result = await processPhoto(input);
    expect(leftoverMetadata(await sharp(result.photo).metadata())).toEqual([]);
    expect(leftoverMetadata(await sharp(result.thumbnail).metadata())).toEqual([]);
  });

  it("reduz a foto grande até 1600 px no lado maior, sem aumentar a pequena", async () => {
    const big = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: { r: 0, g: 0, b: 0 } } })
      .png()
      .toBuffer();
    const bigResult = await processPhoto(big);
    expect([bigResult.width, bigResult.height]).toEqual([PHOTO_MAX_SIDE, Math.round((PHOTO_MAX_SIDE * 2) / 3)]);

    const small = await processPhoto(withGps);
    expect([small.width, small.height]).toEqual([1200, 900]);
  });

  it("faz a miniatura quadrada", async () => {
    const { thumbnail } = await processPhoto(withGps);
    const metadata = await sharp(thumbnail).metadata();
    expect([metadata.width, metadata.height]).toEqual([THUMBNAIL_SIZE, THUMBNAIL_SIZE]);
  });

  it("aplica a orientação da câmera antes de tirar o EXIF", async () => {
    // Uma foto de lado (800 × 600) que a câmera marcou para girar 90°: de pé, fica 600 × 800.
    const sideways = await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 0, g: 0, b: 0 } } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    expect((await sharp(sideways).metadata()).orientation).toBe(6);
    const result = await processPhoto(sideways);
    expect([result.width, result.height]).toEqual([600, 800]);
  });

  it("recusa o que não é foto", async () => {
    await expect(processPhoto(Buffer.from("isto não é uma imagem"))).rejects.toBeInstanceOf(InvalidPhotoError);
  });

  it("recusa formatos fora da lista, como GIF", async () => {
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: { r: 0, g: 0, b: 0 } } })
      .gif()
      .toBuffer();
    await expect(processPhoto(gif)).rejects.toBeInstanceOf(InvalidPhotoError);
  });

  it("recusa a foto cortada no meio", async () => {
    await expect(processPhoto(withGps.subarray(0, Math.floor(withGps.length / 2)))).rejects.toBeInstanceOf(
      InvalidPhotoError,
    );
  });
});

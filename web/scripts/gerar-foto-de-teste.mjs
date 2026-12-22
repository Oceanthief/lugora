/**
 * Gera a foto de exemplo dos testes de fotos (Fatia 7): uma imagem sintética, sem pessoa nem lugar de
 * verdade, com os metadados que um celular grava. Serve para conferir que o app lê a data e o GPS só
 * para sugerir e que o arquivo salvo não leva nenhum deles (teste de aceitação 8, seção 9.5).
 *
 * O GPS fica em cima da Padaria Teste E2E (supabase/fixtures/e2e_places.sql), um lugar fictício dos
 * testes de fluxo. Rodar de novo dá o mesmo arquivo.
 *
 * Uso (em web/): node scripts/gerar-foto-de-teste.mjs
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const OUTPUT = join(dirname(fileURLToPath(import.meta.url)), "..", "test", "fixtures", "foto-com-gps.jpg");

const WIDTH = 1200;
const HEIGHT = 900;

/** Graus decimais em graus, minutos e segundos, no formato de frações do EXIF. */
export function toExifDegrees(decimal) {
  const value = Math.abs(decimal);
  const degrees = Math.floor(value);
  const minutesFull = (value - degrees) * 60;
  const minutes = Math.floor(minutesFull);
  const hundredthsOfSecond = Math.round((minutesFull - minutes) * 60 * 100);
  return `${degrees}/1 ${minutes}/1 ${hundredthsOfSecond}/100`;
}

// Padaria Teste E2E.
const LATITUDE = -21.7625;
const LONGITUDE = -43.3503;

// Um degradê com faixas: tem detalhe suficiente para a compressão não sumir com tudo.
const pixels = Buffer.alloc(WIDTH * HEIGHT * 3);
for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) {
    const i = (y * WIDTH + x) * 3;
    pixels[i] = Math.round((x / WIDTH) * 200 + 30);
    pixels[i + 1] = Math.round((y / HEIGHT) * 160 + 60);
    pixels[i + 2] = (Math.floor(x / 60) + Math.floor(y / 60)) % 2 === 0 ? 170 : 110;
  }
}

const photo = await sharp(pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } })
  .withExif({
    IFD0: { Make: "Lugora", Model: "Foto de teste", Software: "gerar-foto-de-teste.mjs" },
    IFD2: { DateTimeOriginal: "2026:11:20 15:30:00" },
    IFD3: {
      GPSLatitudeRef: LATITUDE < 0 ? "S" : "N",
      GPSLatitude: toExifDegrees(LATITUDE),
      GPSLongitudeRef: LONGITUDE < 0 ? "W" : "E",
      GPSLongitude: toExifDegrees(LONGITUDE),
    },
  })
  .jpeg({ quality: 85 })
  .toBuffer();

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, photo);
console.log(`ok  ${OUTPUT} (${Math.round(photo.length / 1024)} KB)`);

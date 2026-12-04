// Prepara as fotos dos protótipos da Fatia 4.1.
//
// Uso (em web/): npm run fotos:prototipos
// Outra pasta:   npm run fotos:prototipos -- "C:\caminho\da\pasta"
//
// Lê as fotos da pasta (padrão: Imagens\lugora-prototipos, fora do repositório).
// O nome de cada arquivo é o nome do lugar, como está no app ("Bohème Café.jpg");
// acentos e maiúsculas não importam. "capa.jpg" vira a capa do perfil.
//
// Para cada foto, o script:
// - gira conforme a orientação da câmera e reduz para até 1.200 px de largura;
// - grava em WebP, sem nenhum metadado: o sharp só copia EXIF, GPS e afins se
//   alguém pedir (keepMetadata), e aqui ninguém pede;
// - grava uma miniatura quadrada de 400 px, para pinos e listas;
// - relê os arquivos gravados e para com erro se sobrou algum metadado.
//
// Os originais nunca entram no repositório. O resultado vai para
// public/prototipos/fotos/ e a lista, para src/app/prototipos/fotos.json.
// É idempotente: rodar de novo refaz tudo a partir da pasta.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { extname, join, parse } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const WEB = fileURLToPath(new URL("..", import.meta.url));
const OUTPUT_DIR = join(WEB, "public", "prototipos", "fotos");
const MANIFEST_PATH = join(WEB, "src", "app", "prototipos", "fotos.json");
const PLACES_PATH = join(WEB, "src", "data", "places.json");

const PHOTO_WIDTH = 1200;
const THUMB_SIZE = 400;
const READABLE = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff"]);

/** "Bohème Café" vira "boheme-cafe": serve de chave e de nome do arquivo. */
export function slugify(text) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Acha o lugar pelo nome do arquivo: primeiro o nome exato; depois, um único
 * lugar que comece com ele ("Bohème" acha o "Bohème Café"). Mais de um
 * candidato não vale: o script avisa em vez de escolher.
 */
export function matchPlace(fileName, places) {
  const key = slugify(fileName);
  if (!key) return { status: "missing" };
  const exact = places.filter((place) => slugify(place.name) === key);
  if (exact.length === 1) return { status: "ok", place: exact[0] };
  const prefix = places.filter((place) => slugify(place.name).startsWith(`${key}-`));
  if (exact.length === 0 && prefix.length === 1) return { status: "ok", place: prefix[0] };
  const candidates = exact.length > 1 ? exact : prefix;
  return candidates.length > 1 ? { status: "ambiguous", candidates } : { status: "missing" };
}

/** Metadados que não podem sobrar no arquivo gravado. */
export function leftoverMetadata(metadata) {
  return ["exif", "xmp", "iptc", "icc"].filter((field) => metadata[field] !== undefined);
}

async function main() {
  const source = process.argv[2] ?? join(homedir(), "Pictures", "lugora-prototipos");
  if (!existsSync(source)) {
    console.error(`Pasta não encontrada: ${source}`);
    process.exit(1);
  }

  // Importado aqui, para os testes das funções acima não carregarem o sharp.
  const { default: sharp } = await import("sharp");
  const places = JSON.parse(readFileSync(PLACES_PATH, "utf8"));

  rmSync(OUTPUT_DIR, { recursive: true, force: true });
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const manifest = {};
  const skipped = [];
  for (const file of readdirSync(source).sort()) {
    const extension = extname(file).toLowerCase();
    if (!READABLE.has(extension)) {
      if (/^\.hei[cf]$/.test(extension)) skipped.push(`${file}: HEIC não é lido aqui; exporte como JPG`);
      else if (!file.startsWith(".")) skipped.push(`${file}: não é foto`);
      continue;
    }

    const name = parse(file).name;
    let id;
    let slug;
    if (slugify(name) === "capa") {
      id = "capa";
      slug = "capa";
    } else {
      const match = matchPlace(name, places);
      if (match.status === "ambiguous") {
        skipped.push(`${file}: serve para ${match.candidates.map((place) => place.name).join(", ")}; use o nome completo`);
        continue;
      }
      if (match.status === "missing") {
        skipped.push(`${file}: nenhum lugar com esse nome em src/data/places.json`);
        continue;
      }
      id = match.place.id;
      slug = slugify(match.place.name);
    }
    if (manifest[id]) {
      skipped.push(`${file}: o lugar já tem foto (${manifest[id].src})`);
      continue;
    }

    const input = join(source, file);
    const photoPath = join(OUTPUT_DIR, `${slug}.webp`);
    const thumbPath = join(OUTPUT_DIR, `${slug}-mini.webp`);
    // rotate() sem argumento aplica a orientação da câmera antes de o EXIF sumir.
    const photo = await sharp(input)
      .rotate()
      .resize({ width: PHOTO_WIDTH, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toFile(photoPath);
    await sharp(input).rotate().resize(THUMB_SIZE, THUMB_SIZE, { fit: "cover" }).webp({ quality: 70 }).toFile(thumbPath);

    for (const written of [photoPath, thumbPath]) {
      const leftover = leftoverMetadata(await sharp(written).metadata());
      if (leftover.length > 0) throw new Error(`${written} ainda tem metadados: ${leftover.join(", ")}`);
    }

    manifest[id] = {
      src: `/prototipos/fotos/${slug}.webp`,
      thumb: `/prototipos/fotos/${slug}-mini.webp`,
      width: photo.width,
      height: photo.height,
    };
    console.log(`ok  ${file} → ${slug}.webp (${photo.width} × ${photo.height}, ${Math.round(photo.size / 1024)} KB)`);
  }

  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`\n${Object.keys(manifest).length} fotos prontas, sem metadados, em public/prototipos/fotos/.`);
  if (skipped.length > 0) {
    console.log(`\nFicaram de fora (${skipped.length}):`);
    for (const line of skipped) console.log(`- ${line}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import ExifReader from "exifreader";
import sharp from "sharp";

import { runSql } from "./db";
import { chooseChip, choosePlace, goTo, newAccount, visible } from "./helpers";

// Fatia 7, Entrega 1: fotos no registro. A foto de exemplo é sintética e tem a data e o GPS que um
// celular grava; o GPS fica em cima da Padaria Teste E2E (scripts/gerar-foto-de-teste.mjs).
const FIXTURE = join(process.cwd(), "test", "fixtures", "foto-com-gps.jpg");

/** Os metadados que não podem estar no arquivo salvo (teste de aceitação 8, seção 9.5). */
async function expectNoMetadata(request: APIRequestContext, url: string) {
  const response = await request.get(url);
  expect(response.ok()).toBe(true);
  const stored = Buffer.from(await response.body());
  const metadata = await sharp(stored).metadata();
  expect(metadata.format).toBe("webp");
  for (const field of ["exif", "xmp", "iptc", "icc"] as const) expect(metadata[field], field).toBeUndefined();
  const tags = ExifReader.load(stored, { expanded: true });
  expect(tags.gps).toBeUndefined();
  expect(tags.exif).toBeUndefined();
  return metadata;
}

async function attachPhoto(page: Page) {
  await page.getByTestId("photo-input").first().setInputFiles(FIXTURE);
  await expect(visible(page.getByRole("img", { name: "Foto 1" }))).toBeVisible();
}

function userIdOf(email: string): string {
  return runSql(`select id from auth.users where email = '${email}';`);
}

test.describe("fotos no registro", () => {
  test("a foto sugere a data e o lugar, sobe depois de salvar e fica sem metadados", async ({ page }) => {
    const email = await newAccount(page, "fotogps", { allowLocation: true });
    await goTo(page, "/registrar");
    await attachPhoto(page);

    // A data da foto, sem a hora.
    await expect(visible(page.getByLabel("Data da visita"))).toHaveValue("2026-11-20");
    await expect(visible(page.getByText("Data tirada da foto. Você pode mudar."))).toBeVisible();

    // Os lugares perto de onde a foto foi tirada, com a distância até ela.
    const nearby = visible(page.getByRole("list", { name: "Perto de onde a foto foi tirada" }));
    await expect(nearby).toContainText("Padaria Teste E2E");
    await expect(nearby).toContainText("da foto");

    await visible(page.getByLabel(/Descrição da foto 1/)).fill("Fachada da padaria de teste");
    // Visita pública: a foto já vem liberada para a galeria, e dá para desligar.
    await expect(visible(page.getByLabel("Mostrar na galeria do lugar"))).toBeChecked();

    await nearby.getByRole("button", { name: /Padaria Teste E2E/ }).click();
    await chooseChip(page, "4,0");
    await visible(page.getByRole("button", { name: "Salvar visita" })).click();

    const saved = page.getByRole("region", { name: "Visita salva" });
    await expect(saved).toContainText("Foto salva.");
    const thumbnail = saved.getByRole("img", { name: "Fachada da padaria de teste" });
    await expect(thumbnail).toBeVisible();

    // A miniatura vem da pasta privada, por um link temporário, e não tem metadado nenhum.
    const src = await thumbnail.getAttribute("src");
    expect(src).toContain("/storage/v1/object/sign/photos/");
    await expectNoMetadata(page.request, src ?? "");

    // No banco: a foto é da visita, com a descrição e o consentimento da galeria.
    expect(
      runSql(
        `select v.visited_on || '|' || p.alt_text || '|' || p.show_in_gallery || '|' || p.position
         from public.photos p join public.visits v on v.id = p.visit_id
         where p.user_id = '${userIdOf(email)}';`,
      ),
    ).toBe("2026-11-20|Fachada da padaria de teste|true|1");

    // Tirar a foto apaga o cadastro e os arquivos.
    await saved.getByRole("button", { name: "Tirar a foto 1" }).click();
    await expect(saved.getByRole("img", { name: "Fachada da padaria de teste" })).toHaveCount(0);
    expect(runSql(`select count(*) from public.photos where user_id = '${userIdOf(email)}';`)).toBe("0");
    expect(
      runSql(`select count(*) from storage.objects where bucket_id = 'photos' and owner_id = '${userIdOf(email)}';`),
    ).toBe("0");
  });

  test("sem o consentimento de localização, a foto só sugere a data", async ({ page }) => {
    await newAccount(page, "fotosemgps");
    await goTo(page, "/registrar");
    await attachPhoto(page);

    await expect(visible(page.getByLabel("Data da visita"))).toHaveValue("2026-11-20");
    await expect(page.getByRole("list", { name: "Perto de onde a foto foi tirada" })).toHaveCount(0);
    await expect(page.getByText("Perto de onde a foto foi tirada")).toHaveCount(0);
  });

  test("a mudança de data vence a foto, e a data dela vira um botão", async ({ page }) => {
    await newAccount(page, "fotodata");
    await goTo(page, "/registrar");
    const date = visible(page.getByLabel("Data da visita"));
    await date.fill("2026-12-01");
    await attachPhoto(page);

    await expect(date).toHaveValue("2026-12-01");
    await visible(page.getByRole("button", { name: "Usar a data da foto (20/11/2026)" })).click();
    await expect(date).toHaveValue("2026-11-20");
  });

  // Teste de aceitação 8 (seção 9.5), direto no servidor: mesmo a foto original, com GPS, que não passou
  // pela redução do navegador, é salva sem metadados. E a rota só aceita o que a regra deixa.
  test("a rota salva a foto original sem metadados e respeita o limite", async ({ page }) => {
    const email = await newAccount(page, "fotorota");
    await goTo(page, "/registrar");
    await choosePlace(page, "lanchonete teste e2e", "Lanchonete Teste E2E");
    await chooseChip(page, "3,5");
    await visible(page.getByRole("button", { name: "Salvar visita" })).click();
    await expect(page.getByRole("region", { name: "Visita salva" })).toBeVisible();

    const userId = userIdOf(email);
    const visitId = runSql(`select id from public.visits where user_id = '${userId}';`);
    const photo = { name: "foto.jpg", mimeType: "image/jpeg", buffer: readFileSync(FIXTURE) };
    const send = (headers: Record<string, string> = { origin: "http://localhost:3000" }) =>
      page.request.post("/api/fotos", {
        headers,
        multipart: { visitId, screenUserId: userId, altText: "", showInGallery: "true", photo },
      });

    // Outro site não envia: sem a origem do próprio Lugora, a rota recusa.
    expect((await send({})).status()).toBe(403);
    expect((await send({ origin: "https://outro-site.example" })).status()).toBe(403);

    const first = await send();
    expect(first.status()).toBe(201);
    const { photo: stored } = await first.json();
    const metadata = await expectNoMetadata(page.request, stored.url);
    expect([metadata.width, metadata.height]).toEqual([1200, 900]);
    expect([stored.width, stored.height]).toEqual([1200, 900]);
    await expectNoMetadata(page.request, stored.thumbnailUrl);

    // Até 3 por visita: a quarta não entra, nem no banco nem no Storage.
    expect((await send()).status()).toBe(201);
    expect((await send()).status()).toBe(201);
    const fourth = await send();
    expect(fourth.status()).toBe(409);
    expect(await fourth.json()).toEqual({ ok: false, error: "tooManyPhotos" });
    expect(runSql(`select count(*) from public.photos where visit_id = '${visitId}';`)).toBe("3");
    expect(
      runSql(`select count(*) from storage.objects where bucket_id = 'photos' and owner_id = '${userId}';`),
    ).toBe("6");

    // O que não é foto não entra.
    const notPhoto = await page.request.post("/api/fotos", {
      headers: { origin: "http://localhost:3000" },
      multipart: {
        visitId,
        screenUserId: userId,
        photo: { name: "texto.jpg", mimeType: "image/jpeg", buffer: Buffer.from("isto não é uma imagem") },
      },
    });
    expect(notPhoto.status()).toBe(400);
  });
});

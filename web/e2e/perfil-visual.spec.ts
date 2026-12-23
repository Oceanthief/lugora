import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { runSql } from "./db";
import { chooseChip, choosePlace, completeSignup, goTo, newAccount, newEmail, signIn, signOut, visible } from "./helpers";

// Fatia 8, Entrega 3: o visual do perfil. A bio, os favoritos com a capa, o Diário por mês com as fotos
// e o selo "1º a registrar" (seção 7.2), e o que outra pessoa vê de tudo isso (seção 9.3, teste 9).
// A foto de exemplo é sintética, com data e GPS (scripts/gerar-foto-de-teste.mjs).
const FIXTURE = join(process.cwd(), "test", "fixtures", "foto-com-gps.jpg");

/** Um lugar só deste teste: assim, a primeira visita a ele é garantidamente a primeira do Lugora. */
function createPlace(): string {
  const name = `Mirante Perfil E2E ${Math.random().toString(36).slice(2, 7)}`;
  runSql(`
    insert into public.places (name, location, address, city_id, category, is_visitable, is_sensitive, confidence, gers_id)
    select '${name}', extensions.ST_SetSRID(extensions.ST_MakePoint(-43.3450, -21.7550), 4326)::extensions.geography,
      'Rua dos Testes, 9', city.id, 'plaza', true, false, 0.9, 'e2e-${name.slice(-5)}'
    from public.cities as city where city.gers_id = '8b275bf4-2525-4616-b815-f6c777ab419a';
  `);
  return name;
}

async function openRegister(page: Page) {
  await goTo(page, "/registrar");
  const again = page.getByRole("button", { name: "Registrar outra visita" });
  await expect(page.getByLabel("Lugar", { exact: true }).or(again).first()).toBeVisible();
  if (await again.isVisible()) await again.click();
}

test("bio, favoritos, capa e Diário com o selo; outra pessoa vê só o que pode", async ({ page }) => {
  const place = createPlace();

  // A: uma visita pública com foto ao lugar novo, publicada agora, e uma "só eu" na padaria.
  await newAccount(page, "visual-a");
  await openRegister(page);
  await page.getByTestId("photo-input").first().setInputFiles(FIXTURE);
  await expect(visible(page.getByRole("img", { name: "Foto 1" }))).toBeVisible();
  // A data da foto vira a data da visita.
  await expect(visible(page.getByLabel("Data da visita"))).toHaveValue("2026-11-20");
  await choosePlace(page, place.toLowerCase(), place);
  await chooseChip(page, "4,5");
  await visible(page.getByRole("button", { name: "Salvar visita" })).click();
  const saved = page.getByRole("region", { name: "Visita salva" });
  await expect(saved).toContainText("Foto salva.");
  await saved.getByRole("button", { name: "Publicar agora" }).click();
  await saved.getByRole("button", { name: "Sim, publicar agora" }).click();
  await expect(saved).toContainText("Já aparece para os outros.");

  await openRegister(page);
  await choosePlace(page, "padaria teste e2e", "Padaria Teste E2E");
  await chooseChip(page, "3,0");
  await chooseChip(page, "Só eu");
  await visible(page.getByRole("button", { name: "Salvar visita" })).click();
  await expect(page.getByRole("region", { name: "Visita salva" })).toBeVisible();

  // A bio, nas Configurações.
  await goTo(page, "/perfil");
  await visible(page.getByRole("link", { name: "Configurações" })).click();
  await page.waitForURL("**/configuracoes");
  await visible(page.getByLabel("Sobre você")).fill("Gosto de praça e de pão quente.");
  await visible(page.getByRole("button", { name: "Salvar bio" })).click();
  await expect(visible(page.getByText("Bio salva."))).toBeVisible();

  // No perfil: a bio, o Diário por mês com o selo, e ainda sem favoritos.
  await goTo(page, "/perfil");
  await expect(visible(page.getByText("Gosto de praça e de pão quente."))).toBeVisible();
  const diary = visible(page.getByRole("region", { name: "Diário" }));
  await expect(diary.getByRole("heading", { name: "Novembro de 2026", level: 3 })).toBeVisible();
  const mirante = diary.getByRole("listitem").filter({ hasText: place });
  await expect(mirante).toContainText("1º a registrar");
  await expect(mirante.getByRole("img", { name: `Foto da sua visita a ${place}` })).toBeVisible();
  await expect(diary.getByRole("listitem").filter({ hasText: "Padaria Teste E2E" })).toBeVisible();
  await expect(page.getByRole("img", { name: /^Capa do perfil/ })).toHaveCount(0);

  // Escolher o favorito: o primeiro dá a capa.
  await visible(page.getByRole("link", { name: "Escolher favoritos" })).first().click();
  await page.waitForURL("**/perfil/favoritos");
  await visible(page.getByRole("button", { name: new RegExp(place) })).click();
  await expect(visible(page.getByText("1 de 4 escolhidos"))).toBeVisible();
  await visible(page.getByRole("button", { name: "Salvar favoritos" })).click();
  await expect(visible(page.getByText("Favoritos salvos."))).toBeVisible();
  await visible(page.getByRole("link", { name: "Voltar ao perfil" })).click();
  await page.waitForURL(/\/perfil$/);
  const favorites = visible(page.getByRole("region", { name: "Favoritos" }));
  await expect(favorites.getByRole("listitem").filter({ hasText: place })).toBeVisible();
  await expect(visible(page.getByRole("img", { name: `Capa do perfil: foto da sua visita a ${place}` }))).toBeVisible();

  // A aba Quero ir, só da dona.
  await visible(page.getByRole("link", { name: "Quero ir" }).and(page.locator('nav[aria-label="Partes do perfil"] a'))).click();
  await page.waitForURL("**/perfil?aba=quero-ir");
  await expect(visible(page.getByText("Nenhum lugar na lista ainda. Só você vê o Quero ir."))).toBeVisible();

  const username = (await visible(page.getByText(/^@e2e_/)).first().textContent())?.replace("@", "").trim();
  expect(username).toBeTruthy();

  // B abre o perfil de A: a bio, a capa e o favorito; no Diário, só a visita pública, com a foto e o selo.
  await signOut(page);
  await visible(page.locator('a[href="/entrar"]')).first().click();
  await signIn(page, newEmail("visual-b"), "/cadastro");
  await completeSignup(page, "visual-b");
  await page.goto(`/perfil/${username}`);

  await expect(visible(page.getByRole("heading", { name: "Pessoa visual-a", level: 1 }))).toBeVisible();
  await expect(visible(page.getByText("Gosto de praça e de pão quente."))).toBeVisible();
  await expect(visible(page.getByRole("img", { name: `Capa do perfil: foto da visita de Pessoa visual-a a ${place}` }))).toBeVisible();
  await expect(visible(page.getByRole("region", { name: "Favoritos" })).getByRole("listitem").filter({ hasText: place })).toBeVisible();
  const publicDiary = visible(page.getByRole("region", { name: "Diário" }));
  await expect(publicDiary.getByRole("listitem").filter({ hasText: place })).toContainText("1º a registrar");
  await expect(publicDiary.getByRole("img", { name: `Foto da visita de Pessoa visual-a a ${place}` })).toBeVisible();
  await expect(page.getByText("Padaria Teste E2E")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Quero ir" }).and(page.locator('nav[aria-label="Partes do perfil"] a'))).toHaveCount(0);

  // B visita o mesmo lugar: chegou depois, sem selo (seção 7.2).
  await openRegister(page);
  await choosePlace(page, place.toLowerCase(), place);
  await chooseChip(page, "4,0");
  await visible(page.getByRole("button", { name: "Salvar visita" })).click();
  await expect(page.getByRole("region", { name: "Visita salva" })).toBeVisible();
  await goTo(page, "/perfil");
  const ownDiary = visible(page.getByRole("region", { name: "Diário" }));
  await expect(ownDiary.getByRole("listitem").filter({ hasText: place })).toBeVisible();
  await expect(ownDiary.getByText("1º a registrar")).toHaveCount(0);
});

import { expect, test } from "@playwright/test";

import {
  completeSignup,
  fillSignup,
  goTo,
  markCity,
  newAccount,
  newEmail,
  profileNumber,
  signIn,
  signOut,
  visible,
} from "./helpers";

// Fatia 6: as cidades marcadas em "Já estive", do cadastro ao mapa, e os países (Entrega 3).
// As cidades "… Teste E2E" vêm de supabase/fixtures/e2e_cities.sql.

test("aceite: quem marca 3 cidades no cadastro já sai com o mapa preenchido", async ({ page }) => {
  await signIn(page, newEmail("marca"), "/cadastro");
  await fillSignup(page, "marca");

  await markCity(page, "porto teste", "Porto Teste E2E");
  await markCity(page, "rosario teste", "Rosário Teste E2E");
  await markCity(page, "são paulo", "São Paulo");
  await expect(visible(page.getByRole("heading", { name: "3 cidades marcadas" }))).toBeVisible();
  // No cadastro é só tocar: o ano fica para o perfil.
  await expect(page.getByRole("combobox")).toHaveCount(0);

  await visible(page.getByRole("link", { name: "Ver meu mapa" })).click();
  await page.waitForURL("**/mapa");
  // Só há cidades de fora, então o mapa abre em Viagens, sem o aviso de mapa vazio.
  await expect(page.getByRole("button", { name: "Viagens" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Seu mapa ainda está vazio")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Porto Teste E2E, Porto, Portugal, já estive" })).toBeVisible();

  await page.getByRole("button", { name: "Ver lista" }).click();
  const list = page.locator("#map-list");
  for (const city of ["Porto Teste E2E", "Rosário Teste E2E", "São Paulo"]) await expect(list).toContainText(city);
  // Em Viagens, a lista agrupa as cidades por país.
  for (const country of ["Portugal", "Argentina", "Brasil"]) {
    await expect(list.getByRole("heading", { name: country, exact: true })).toBeVisible();
  }
  await expect(list).toContainText("Só cidades marcadas");

  // A cidade marcada conta em cidades e países, mas não em lugares e visitas.
  await goTo(page, "/perfil");
  await expect(profileNumber(page, "Países")).toHaveText("3");
  await expect(profileNumber(page, "Cidades")).toHaveText("3");
  await expect(profileNumber(page, "Lugares")).toHaveText("0");
  await expect(profileNumber(page, "Visitas")).toHaveText("0");
});

test("no perfil, marca, põe o ano e tira uma cidade", async ({ page }) => {
  await newAccount(page, "perfil");
  await visible(page.getByRole("link", { name: "Marcar cidades" })).click();
  await page.waitForURL("**/perfil/ja-estive");

  await markCity(page, "ilha teste", "Ilha Teste E2E");
  await markCity(page, "porto teste", "Porto Teste E2E");
  await markCity(page, "aldeia teste", "Aldeia Teste E2E");
  // A área em disputa aparece com o aviso no nome.
  await expect(visible(page.getByText("Cisjordânia (área em disputa)")).first()).toBeVisible();
  // Quem já está marcada não dá para marcar de novo.
  await visible(page.getByLabel("Cidade", { exact: true })).fill("porto teste");
  await expect(visible(page.getByRole("button", { name: /^Porto Teste E2E.*Já marcada/ }))).toBeDisabled();

  const year = visible(page.getByLabel("Ano em que você esteve em Porto Teste E2E (opcional)"));
  // O ano que vem ainda não aconteceu.
  await expect(year.locator("option", { hasText: String(new Date().getFullYear() + 1) })).toHaveCount(0);
  await year.selectOption("2019");
  await expect(visible(page.getByText("Ano de Porto Teste E2E salvo."))).toBeVisible();
  await page.reload();
  await expect(year).toHaveValue("2019");

  // Aruba é um território e conta como país à parte; a área em disputa conta só como cidade.
  await goTo(page, "/perfil");
  await expect(profileNumber(page, "Cidades")).toHaveText("3");
  await expect(profileNumber(page, "Países")).toHaveText("2");

  await visible(page.getByRole("link", { name: "Ver e marcar cidades" })).click();
  await visible(page.getByRole("button", { name: "Tirar Porto Teste E2E" })).click();
  await expect(visible(page.getByText("Porto Teste E2E saiu da lista."))).toBeVisible();
  await expect(visible(page.getByRole("heading", { name: "2 cidades marcadas" }))).toBeVisible();
  await goTo(page, "/perfil");
  await expect(profileNumber(page, "Cidades")).toHaveText("2");
  await expect(profileNumber(page, "Países")).toHaveText("1");
});

test("as cidades marcadas não passam para a pessoa seguinte no mesmo aparelho", async ({ page }) => {
  await signIn(page, newEmail("marca-a"), "/cadastro");
  await fillSignup(page, "marca-a");
  await markCity(page, "porto teste", "Porto Teste E2E");
  await visible(page.getByRole("link", { name: "Ver meu mapa" })).click();
  await page.waitForURL("**/mapa");

  await signOut(page);
  await visible(page.locator('a[href="/entrar"]')).first().click();
  await signIn(page, newEmail("marca-b"), "/cadastro");
  await completeSignup(page, "marca-b");

  await expect(profileNumber(page, "Cidades")).toHaveText("0");
  await goTo(page, "/mapa");
  await expect(visible(page.getByRole("heading", { name: "Seu mapa ainda está vazio" }))).toBeVisible();
  // Nem na tela, nem escondido na página.
  await expect(page.getByText("Porto Teste E2E")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Porto Teste E2E/ })).toHaveCount(0);
});

import { expect, type Page, test } from "@playwright/test";

import { chooseChip, goTo, newAccount, placeField, signOut, visible } from "./helpers";

/** Nomes únicos, e diferentes dos lugares de e2e_places.sql: os outros testes procuram aqueles pelo nome. */
const unique = (name: string) => `${name} E2E ${Math.random().toString(36).slice(2, 7)}`;

const newPlaceForm = (page: Page) => visible(page.getByRole("region", { name: "Lugar novo" }));
const similar = (page: Page) => visible(page.getByRole("region", { name: "Você quis dizer…?" }));
const savedPanel = (page: Page) => page.getByRole("region", { name: "Visita salva" });

/** Busca, não acha e abre o formulário do lugar novo. */
async function openNewPlace(page: Page, name: string, category: string) {
  await goTo(page, "/registrar");
  await placeField(page).fill(name);
  await visible(page.getByRole("button", { name: "Não achei o lugar" })).click();
  // O nome digitado na busca já vem preenchido.
  await expect(newPlaceForm(page).getByLabel("Nome do lugar")).toHaveValue(name);
  await newPlaceForm(page).getByLabel("Categoria").selectOption({ label: category });
}

async function saveVisit(page: Page) {
  await chooseChip(page, "4,0");
  await visible(page.getByRole("button", { name: "Salvar visita" })).click();
}

// Fatia 5, Entrega 1. O GPS de mentira fica a uns 30 m da Lanchonete Teste E2E (supabase/fixtures/e2e_places.sql).
test.describe("lugar novo, com o GPS no lugar", () => {
  test.use({ geolocation: { latitude: -21.7483, longitude: -43.3594, accuracy: 10 }, permissions: ["geolocation"] });

  test("pergunta se é um lugar parecido e cria já verificado", async ({ page }) => {
    const name = unique("Lanchonete do Teste");
    await newAccount(page, "lugargps", { allowLocation: true });
    await openNewPlace(page, name, "Lanchonete");

    // Sem marcar o ponto, não segue.
    await newPlaceForm(page).getByRole("button", { name: "Continuar" }).click();
    await expect(newPlaceForm(page)).toContainText("Arraste o mapa até o lugar.");
    await newPlaceForm(page).getByRole("button", { name: "Estou no lugar agora" }).click();
    await expect(newPlaceForm(page)).toContainText("O mapa está em você.");
    await expect(newPlaceForm(page)).not.toContainText("Arraste o mapa até o lugar.");
    await newPlaceForm(page).getByRole("button", { name: "Continuar" }).click();

    // Aceite: a 30 m de um lugar com nome parecido, o app pergunta antes de criar.
    await expect(similar(page)).toContainText("Lanchonete Teste E2E");
    await expect(similar(page)).toContainText("do pino");
    await similar(page).getByRole("button", { name: "Nenhum destes, criar o lugar novo" }).click();

    await expect(visible(page.getByText("Lugar novo, Lanchonete"))).toBeVisible();
    await saveVisit(page);
    await expect(savedPanel(page)).toContainText(`Lugar criado: ${name}.`);
    await expect(savedPanel(page)).not.toContainText("não verificado");
  });

  test("escolher o lugar parecido não cria outro", async ({ page }) => {
    await newAccount(page, "lugarparecido", { allowLocation: true });
    await openNewPlace(page, unique("Lanchonete do Teste"), "Lanchonete");
    await newPlaceForm(page).getByRole("button", { name: "Estou no lugar agora" }).click();
    await expect(newPlaceForm(page)).toContainText("O mapa está em você.");
    await newPlaceForm(page).getByRole("button", { name: "Continuar" }).click();
    await similar(page).getByRole("button", { name: /Lanchonete Teste E2E.*Rua dos Testes, 1/ }).click();

    await expect(visible(page.getByText("Rua dos Testes, 1"))).toBeVisible();
    await saveVisit(page);
    await expect(savedPanel(page)).toBeVisible();
    await expect(savedPanel(page)).not.toContainText("Lugar criado");
  });
});

test("sem GPS, o lugar fica não verificado até outra pessoa registrar visita", async ({ page }) => {
  const name = unique("Doceria Inventada");
  await newAccount(page, "lugarmapa");
  await openNewPlace(page, name, "Doceria");

  // O pino fica parado no meio, e a pessoa arrasta o mapa.
  const map = newPlaceForm(page).locator("canvas.maplibregl-canvas");
  await map.scrollIntoViewIfNeeded();
  const box = await map.boundingBox();
  if (!box) throw new Error("O mapa não apareceu.");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 60, box.y + box.height / 2 - 40, { steps: 8 });
  await page.mouse.up();

  await newPlaceForm(page).getByRole("button", { name: "Continuar" }).click();
  await expect(visible(page.getByText("Lugar novo, Doceria"))).toBeVisible();
  await saveVisit(page);
  await expect(savedPanel(page)).toContainText("Ele aparece como “não verificado”");
  await signOut(page);

  // Aceite: outra pessoa acha o lugar, com o selo.
  await newAccount(page, "lugaroutra");
  await goTo(page, "/registrar");
  await placeField(page).fill(name);
  const option = visible(page.getByRole("button", { name: new RegExp(name) }));
  await expect(option).toContainText("Não verificado");
  await option.click();
  await saveVisit(page);
  await expect(savedPanel(page)).toBeVisible();

  // A segunda pessoa confirmou o lugar: o selo some.
  await savedPanel(page).getByRole("button", { name: "Registrar outra visita" }).click();
  await placeField(page).fill(name);
  await expect(option).toBeVisible();
  await expect(option).not.toContainText("Não verificado");
});

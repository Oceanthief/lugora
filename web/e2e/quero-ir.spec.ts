import { expect, type Page, test } from "@playwright/test";

import { brDate, goTo, newAccount, signIn, signOut, visible } from "./helpers";

const PLACE = "Padaria Teste E2E";
const LINK = "https://www.instagram.com/p/e2e123/";

/**
 * A busca fica dentro do formulário. Procurar o botão do lugar só ali evita
 * tocar sem querer no "Tirar da lista" do mesmo lugar, que também tem o nome.
 */
const addForm = (page: Page) => visible(page.getByRole("form", { name: "Adicionar lugar" }));

async function choosePlaceToAdd(page: Page) {
  await addForm(page).getByLabel("Lugar", { exact: true }).fill("padaria teste e2e");
  await addForm(page).getByRole("button", { name: new RegExp(PLACE) }).first().click();
}

async function save(page: Page) {
  await addForm(page).getByRole("button", { name: "Salvar no Quero ir" }).click();
}

const myList = (page: Page) => visible(page.getByRole("list", { name: "Sua lista" }));
const emptyList = (page: Page) => visible(page.getByText("Sua lista está vazia.", { exact: false }));

// Fatia 4.3: o "Quero ir" de verdade (seção 7.14).
test.describe("quero ir", () => {
  test("salva um lugar com o link de onde viu, só a dona vê, e tira da lista", async ({ page }) => {
    const emailA = await newAccount(page, "queroir");
    await goTo(page, "/quero-ir");
    await expect(emptyList(page)).toBeVisible();

    // Link de outro site: recusado antes de salvar.
    await choosePlaceToAdd(page);
    await addForm(page).getByLabel(/Onde você viu/).fill("https://www.facebook.com/padaria");
    await save(page);
    await expect(addForm(page)).toContainText("Use um link do TikTok, Instagram, YouTube ou Google Maps");

    await addForm(page).getByLabel(/Onde você viu/).fill(LINK);
    await save(page);
    await expect(addForm(page)).toContainText(`Salvo no Quero ir: ${PLACE}.`);

    // Aceite: o link aparece no item e abre em outra aba.
    const item = myList(page).getByRole("listitem").filter({ hasText: PLACE });
    const link = item.getByRole("link", { name: /Onde eu vi: Instagram/ });
    await expect(link).toHaveAttribute("href", LINK);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    // Só a data, nunca a hora.
    await expect(item).toContainText(`Adicionado em ${brDate()}`);
    await expect(item).not.toContainText(/\d{1,2}:\d{2}/);

    // O mesmo lugar de novo: avisa, sem repetir.
    await choosePlaceToAdd(page);
    await save(page);
    await expect(addForm(page)).toContainText("Este lugar já está no seu Quero ir.");
    await expect(myList(page).getByRole("listitem")).toHaveCount(1);

    // Aceite: outra pessoa não vê a lista de A.
    await signOut(page);
    await newAccount(page, "queroir-outra");
    await goTo(page, "/quero-ir");
    await expect(emptyList(page)).toBeVisible();
    await expect(visible(page.getByText(PLACE))).toHaveCount(0);

    // De volta a A: o lugar continua lá, e ela o tira da lista.
    await signOut(page);
    await signIn(page, emailA, "/perfil");
    await goTo(page, "/quero-ir");
    await myList(page)
      .getByRole("listitem")
      .filter({ hasText: PLACE })
      .getByRole("button", { name: /Tirar da lista/ })
      .click();
    await expect(emptyList(page)).toBeVisible();
  });
});

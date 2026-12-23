import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import {
  brDate,
  chooseChip,
  choosePlace,
  goTo,
  newAccount,
  visible,
} from "./helpers";

// Fatia 9, Entrega 2: o feed traz só o que quem você segue deixou ver (testes 1 e 3 da seção 9.5),
// com a foto grande, e o "Em alta" conta as pessoas das visitas públicas.

const FIXTURE = join(process.cwd(), "test", "fixtures", "foto-com-gps.jpg");

/** A data de hoje como o campo de data espera: 2026-12-23, no horário de Brasília. */
function todayIso(): string {
  const [day, month, year] = brDate(0).split("/");
  return `${year}-${month}-${day}`;
}

async function openRegister(page: Page) {
  await goTo(page, "/registrar");
  const again = page.getByRole("button", { name: "Registrar outra visita" });
  await expect(
    page.getByLabel("Lugar", { exact: true }).or(again).first(),
  ).toBeVisible();
  if (await again.isVisible()) await again.click();
}

async function publishNow(page: Page) {
  const saved = page.getByRole("region", { name: "Visita salva" });
  await saved.getByRole("button", { name: "Publicar agora" }).click();
  await saved.getByRole("button", { name: "Sim, publicar agora" }).click();
  await expect(saved).toContainText("Já aparece para os outros.");
}

test("o feed mostra as visitas de quem você segue, com foto e ocasião, e o Em alta conta as pessoas", async ({
  page,
  browser,
}) => {
  test.setTimeout(240_000);

  // A, num navegador próprio: uma visita pública com foto e ocasião, de hoje, e uma "só eu".
  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await newAccount(pageA, "feed-a");
  await openRegister(pageA);
  await pageA.getByTestId("photo-input").first().setInputFiles(FIXTURE);
  await expect(
    visible(pageA.getByRole("img", { name: "Foto 1" })),
  ).toBeVisible();
  await visible(pageA.getByLabel("Data da visita")).fill(todayIso());
  await choosePlace(pageA, "lanchonete teste e2e", "Lanchonete Teste E2E");
  await chooseChip(pageA, "4,5");
  await chooseChip(pageA, "Com amigos");
  await visible(pageA.getByRole("button", { name: "Salvar visita" })).click();
  await publishNow(pageA);
  await openRegister(pageA);
  await choosePlace(pageA, "padaria teste e2e", "Padaria Teste E2E");
  await chooseChip(pageA, "3,0");
  await chooseChip(pageA, "Só eu");
  await visible(pageA.getByRole("button", { name: "Salvar visita" })).click();
  await expect(
    pageA.getByRole("region", { name: "Visita salva" }),
  ).toBeVisible();
  await contextA.close();

  // B, sem seguir ninguém: feed vazio, com a busca de pessoas aberta.
  await newAccount(page, "feed-b");
  await goTo(page, "/feed");
  await expect(
    visible(page.getByText(/^Ainda não há visitas de quem você segue/)),
  ).toBeVisible();
  await visible(page.getByLabel("Nome ou @")).fill("Pessoa feed-a");
  await visible(page.getByRole("button", { name: "Buscar" })).click();
  await visible(
    page.getByRole("link", { name: "Abrir o perfil de Pessoa feed-a" }),
  )
    .first()
    .click();
  await page.waitForURL("**/perfil/e2e_*");
  await visible(
    page.getByRole("button", { name: "Seguir", exact: true }),
  ).click();
  await expect(
    visible(page.getByText("Você segue Pessoa feed-a.")),
  ).toBeVisible();

  // Seguindo A: a visita pública aparece, com a foto, a ocasião e a data; a "só eu" não.
  await goTo(page, "/feed");
  const feed = visible(
    page.getByRole("list", { name: "Visitas de quem você segue" }),
  );
  await expect(feed).toContainText("Pessoa feed-a");
  await expect(feed).toContainText("Lanchonete Teste E2E");
  await expect(feed).toContainText("Com amigos");
  await expect(feed).toContainText(brDate(0));
  await expect(
    feed.getByRole("img", {
      name: "Foto da visita de Pessoa feed-a a Lanchonete Teste E2E",
    }),
  ).toBeVisible();
  await expect(feed).not.toContainText("Padaria Teste E2E");

  // B também visita a Lanchonete, em público: o "Em alta" passa a contar as duas.
  await openRegister(page);
  await choosePlace(page, "lanchonete teste e2e", "Lanchonete Teste E2E");
  await chooseChip(page, "4,0");
  await visible(page.getByRole("button", { name: "Salvar visita" })).click();
  await publishNow(page);
  await goTo(page, "/feed");
  const trending = visible(
    page.getByRole("region", { name: /^Em alta em Juiz de Fora/ }),
  ).first();
  await expect(trending).toContainText("Lanchonete Teste E2E");
  await expect(trending).toContainText(/\d+ pessoas/);
  // As próprias visitas ficam no Diário, não no feed.
  await expect(
    visible(page.getByRole("list", { name: "Visitas de quem você segue" })),
  ).not.toContainText("Pessoa feed-b");
});

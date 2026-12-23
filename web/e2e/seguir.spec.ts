import { expect, test, type Page } from "@playwright/test";

import { chooseChip, choosePlace, goTo, newAccount, signIn, signOut, visible } from "./helpers";

// Fatia 9, Entrega 1: seguir é unilateral, perfil privado exige aprovação, e o pedido pendente
// não libera as visitas "seguidores" (teste 3 da seção 9.5).

const diary = (page: Page) => visible(page.getByRole("region", { name: "Diário" }));

test("seguir libera as visitas 'seguidores'; o perfil privado vira pedido, que a dona aceita", async ({ page }) => {
  test.setTimeout(240_000);

  // A: uma visita "seguidores", publicada agora.
  const emailA = await newAccount(page, "seguir-a");
  await goTo(page, "/registrar");
  await choosePlace(page, "lanchonete teste e2e", "Lanchonete Teste E2E");
  await chooseChip(page, "4,0");
  await chooseChip(page, "Seguidores");
  await visible(page.getByRole("button", { name: "Salvar visita" })).click();
  const saved = page.getByRole("region", { name: "Visita salva" });
  await saved.getByRole("button", { name: "Publicar agora" }).click();
  await saved.getByRole("button", { name: "Sim, publicar agora" }).click();
  await expect(saved).toContainText("Já aparece para quem segue você.");

  await goTo(page, "/perfil");
  const usernameA = (await visible(page.getByText(/^@e2e_/)).first().textContent())?.replace("@", "").trim();
  expect(usernameA).toBeTruthy();
  await expect(visible(page.getByRole("link", { name: "0 seguidores" }))).toBeVisible();
  await signOut(page);

  // B acha A pelo Feed e segue: o perfil é público, então já vale.
  await newAccount(page, "seguir-b");
  await goTo(page, "/feed");
  await visible(page.getByLabel("Nome ou @")).fill("Pessoa seguir-a");
  await visible(page.getByRole("button", { name: "Buscar" })).click();
  await visible(page.getByRole("link", { name: "Abrir o perfil de Pessoa seguir-a" })).first().click();
  await page.waitForURL(`**/perfil/${usernameA}`);
  await expect(diary(page)).not.toContainText("Lanchonete Teste E2E");
  await expect(visible(page.getByText("Perfil privado"))).toHaveCount(0);
  await visible(page.getByRole("button", { name: "Seguir", exact: true })).click();
  await expect(visible(page.getByText("Você segue Pessoa seguir-a."))).toBeVisible();

  await page.goto(`/perfil/${usernameA}`);
  await expect(diary(page)).toContainText("Lanchonete Teste E2E");
  await expect(visible(page.getByText("1 seguidor", { exact: true }))).toBeVisible();
  await expect(visible(page.getByRole("button", { name: "Deixar de seguir" }))).toBeVisible();
  await signOut(page);

  // A fecha o perfil.
  await signIn(page, emailA, "/perfil");
  await expect(visible(page.getByRole("link", { name: "1 seguidor" }))).toBeVisible();
  await visible(page.getByRole("link", { name: "Configurações" })).click();
  await page.waitForURL("**/configuracoes");
  await visible(page.getByLabel("Perfil privado")).check();
  await expect(visible(page.getByText("Salvo.")).first()).toBeVisible();
  await signOut(page);

  // C pede para seguir: fica pendente e não vê nada ainda.
  const emailC = await newAccount(page, "seguir-c");
  await page.goto(`/perfil/${usernameA}`);
  await expect(visible(page.getByText("Perfil privado"))).toBeVisible();
  await visible(page.getByRole("button", { name: "Pedir para seguir" })).click();
  await expect(visible(page.getByText(/^Pedido enviado\./))).toBeVisible();
  await page.goto(`/perfil/${usernameA}`);
  await expect(diary(page)).not.toContainText("Lanchonete Teste E2E");
  await expect(visible(page.getByRole("button", { name: "Cancelar pedido" }))).toBeVisible();
  await page.goto("/perfil/seguindo");
  const requestRow = visible(page.getByRole("link", { name: "Abrir o perfil de Pessoa seguir-a" }));
  await expect(requestRow).toContainText("Pedido enviado");
  await signOut(page);

  // A aceita o pedido.
  await signIn(page, emailA, "/perfil");
  await visible(page.getByRole("link", { name: "1 pedido para responder" })).click();
  await page.waitForURL("**/perfil/seguidores");
  const requests = visible(page.getByRole("region", { name: "Pedidos para seguir você" }));
  await expect(requests).toContainText("Pessoa seguir-c");
  await requests.getByRole("button", { name: "Aceitar" }).click();
  await expect(visible(page.getByRole("region", { name: "Pedidos para seguir você" }))).toHaveCount(0);
  await expect(visible(page.getByRole("link", { name: "Abrir o perfil de Pessoa seguir-c" }))).toBeVisible();
  await goTo(page, "/perfil");
  await expect(visible(page.getByRole("link", { name: "2 seguidores" }))).toBeVisible();
  await signOut(page);

  // Aceita, C vê a visita "seguidores".
  await signIn(page, emailC, "/perfil");
  await page.goto(`/perfil/${usernameA}`);
  await expect(diary(page)).toContainText("Lanchonete Teste E2E");
  await expect(visible(page.getByRole("button", { name: "Deixar de seguir" }))).toBeVisible();
});

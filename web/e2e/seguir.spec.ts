import { expect, test, type Page } from "@playwright/test";

import {
  chooseChip,
  choosePlace,
  goTo,
  newAccount,
  signOut,
  visible,
} from "./helpers";

// Fatia 9, Entrega 1: seguir é unilateral, perfil privado exige aprovação, e o pedido pendente
// não libera as visitas "seguidores" (teste 3 da seção 9.5).

const diary = (page: Page) =>
  visible(page.getByRole("region", { name: "Diário" }));

test("seguir libera as visitas 'seguidores'; o perfil privado vira pedido, que a dona aceita", async ({
  page,
  browser,
}) => {
  test.setTimeout(240_000);

  // A fica logada num navegador próprio: o Supabase local manda um código por e-mail a cada
  // 60 segundos, e A precisa agir entre os passos de B e de C.
  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await newAccount(pageA, "seguir-a");
  await goTo(pageA, "/registrar");
  await choosePlace(pageA, "lanchonete teste e2e", "Lanchonete Teste E2E");
  await chooseChip(pageA, "4,0");
  await chooseChip(pageA, "Seguidores");
  await visible(pageA.getByRole("button", { name: "Salvar visita" })).click();
  const saved = pageA.getByRole("region", { name: "Visita salva" });
  await saved.getByRole("button", { name: "Publicar agora" }).click();
  await saved.getByRole("button", { name: "Sim, publicar agora" }).click();
  await expect(saved).toContainText("Já aparece para quem segue você.");

  await goTo(pageA, "/perfil");
  const usernameA = (
    await visible(pageA.getByText(/^@e2e_/))
      .first()
      .textContent()
  )
    ?.replace("@", "")
    .trim();
  expect(usernameA).toBeTruthy();
  await expect(
    visible(pageA.getByRole("link", { name: "0 seguidores" })),
  ).toBeVisible();

  // B acha A pelo Feed e segue: o perfil é público, então já vale.
  await newAccount(page, "seguir-b");
  await goTo(page, "/feed");
  await visible(page.getByLabel("Nome ou @")).fill("Pessoa seguir-a");
  await visible(page.getByRole("button", { name: "Buscar" })).click();
  await visible(
    page.getByRole("link", { name: "Abrir o perfil de Pessoa seguir-a" }),
  )
    .first()
    .click();
  await page.waitForURL(`**/perfil/${usernameA}`);
  await expect(diary(page)).not.toContainText("Lanchonete Teste E2E");
  await expect(visible(page.getByText("Perfil privado"))).toHaveCount(0);
  await visible(
    page.getByRole("button", { name: "Seguir", exact: true }),
  ).click();
  await expect(
    visible(page.getByText("Você segue Pessoa seguir-a.")),
  ).toBeVisible();

  await page.goto(`/perfil/${usernameA}`);
  await expect(diary(page)).toContainText("Lanchonete Teste E2E");
  await expect(
    visible(page.getByText("1 seguidor", { exact: true })),
  ).toBeVisible();
  await expect(
    visible(page.getByRole("button", { name: "Deixar de seguir" })),
  ).toBeVisible();
  await signOut(page);

  // A fecha o perfil.
  await pageA.goto("/perfil");
  await expect(
    visible(pageA.getByRole("link", { name: "1 seguidor" })),
  ).toBeVisible();
  await visible(pageA.getByRole("link", { name: "Configurações" })).click();
  await pageA.waitForURL("**/configuracoes");
  await visible(pageA.getByLabel("Perfil privado")).check();
  await expect(visible(pageA.getByText("Salvo.")).first()).toBeVisible();

  // C pede para seguir: fica pendente e não vê nada ainda.
  await newAccount(page, "seguir-c");
  await page.goto(`/perfil/${usernameA}`);
  await expect(visible(page.getByText("Perfil privado"))).toBeVisible();
  await visible(
    page.getByRole("button", { name: "Pedir para seguir" }),
  ).click();
  await expect(visible(page.getByText(/^Pedido enviado\./))).toBeVisible();
  await page.goto(`/perfil/${usernameA}`);
  await expect(diary(page)).not.toContainText("Lanchonete Teste E2E");
  await expect(
    visible(page.getByRole("button", { name: "Cancelar pedido" })),
  ).toBeVisible();
  await page.goto("/perfil/seguindo");
  await expect(
    visible(
      page.getByRole("link", { name: "Abrir o perfil de Pessoa seguir-a" }),
    ),
  ).toContainText("Pedido enviado");

  // A aceita o pedido.
  await pageA.goto("/perfil");
  await visible(
    pageA.getByRole("link", { name: "1 pedido para responder" }),
  ).click();
  await pageA.waitForURL("**/perfil/seguidores");
  const requests = visible(
    pageA.getByRole("region", { name: "Pedidos para seguir você" }),
  );
  await expect(requests).toContainText("Pessoa seguir-c");
  await requests.getByRole("button", { name: "Aceitar" }).click();
  await expect(
    visible(pageA.getByRole("region", { name: "Pedidos para seguir você" })),
  ).toHaveCount(0);
  await expect(
    visible(
      pageA.getByRole("link", { name: "Abrir o perfil de Pessoa seguir-c" }),
    ),
  ).toBeVisible();
  await pageA.goto("/perfil");
  await expect(
    visible(pageA.getByRole("link", { name: "2 seguidores" })),
  ).toBeVisible();
  await contextA.close();

  // Aceita, C vê a visita "seguidores".
  await page.goto(`/perfil/${usernameA}`);
  await expect(diary(page)).toContainText("Lanchonete Teste E2E");
  await expect(
    visible(page.getByRole("button", { name: "Deixar de seguir" })),
  ).toBeVisible();
});

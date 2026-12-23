import { expect, test } from "@playwright/test";

import { chooseChip, choosePlace, goTo, newAccount, visible } from "./helpers";

// Fatia 9, Entrega 3: denunciar registra sem revelar nada, e bloquear esconde as duas pessoas uma da
// outra (seção 7.13), desfazendo o seguir. Desbloquear só devolve a visibilidade.

test("denunciar o perfil, bloquear a pessoa (some do feed e do /perfil) e desbloquear nas Configurações", async ({
  page,
  browser,
}) => {
  test.setTimeout(240_000);

  // A, num navegador próprio: uma visita pública publicada agora.
  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await newAccount(pageA, "bloq-a");
  await goTo(pageA, "/registrar");
  await choosePlace(pageA, "lanchonete teste e2e", "Lanchonete Teste E2E");
  await chooseChip(pageA, "4,0");
  await chooseChip(pageA, "Público");
  await visible(pageA.getByRole("button", { name: "Salvar visita" })).click();
  const saved = pageA.getByRole("region", { name: "Visita salva" });
  await saved.getByRole("button", { name: "Publicar agora" }).click();
  await saved.getByRole("button", { name: "Sim, publicar agora" }).click();
  await expect(saved).toContainText("Já aparece para os outros.");
  await goTo(pageA, "/perfil");
  const usernameA = (
    await visible(pageA.getByText(/^@e2e_/))
      .first()
      .textContent()
  )
    ?.replace("@", "")
    .trim();
  expect(usernameA).toBeTruthy();

  // B segue A e vê a visita no feed.
  await newAccount(page, "bloq-b");
  await page.goto(`/perfil/${usernameA}`);
  await visible(
    page.getByRole("button", { name: "Seguir", exact: true }),
  ).click();
  await expect(
    visible(page.getByText("Você segue Pessoa bloq-a.")),
  ).toBeVisible();
  await goTo(page, "/feed");
  const feed = visible(
    page.getByRole("list", { name: "Visitas de quem você segue" }),
  );
  await expect(feed).toContainText("Lanchonete Teste E2E");

  // B denuncia a visita pelo cartão do feed. A segunda vez avisa que já foi.
  await visible(
    page.getByRole("button", { name: "Mais opções sobre Pessoa bloq-a" }),
  )
    .first()
    .click();
  await visible(page.getByRole("button", { name: "Denunciar visita" })).click();
  const reportDialog = page.getByRole("dialog", { name: "Denunciar visita" });
  await reportDialog.getByLabel("Conteúdo ofensivo").check();
  await reportDialog.getByRole("button", { name: "Enviar denúncia" }).click();
  await expect(reportDialog).toContainText(
    "Denúncia enviada. Obrigado por avisar.",
  );
  await reportDialog.getByRole("button", { name: "Fechar" }).click();

  // B denuncia o perfil de A e, em seguida, bloqueia. A tela vai para o Feed, vazio.
  await page.goto(`/perfil/${usernameA}`);
  await visible(
    page.getByRole("button", { name: "Mais opções sobre Pessoa bloq-a" }),
  ).click();
  await visible(page.getByRole("button", { name: "Denunciar perfil" })).click();
  const profileReport = page.getByRole("dialog", { name: "Denunciar perfil" });
  await profileReport.getByRole("button", { name: "Enviar denúncia" }).click();
  await expect(profileReport).toContainText("Denúncia enviada.");
  await profileReport.getByRole("button", { name: "Fechar" }).click();
  await visible(
    page.getByRole("button", { name: "Mais opções sobre Pessoa bloq-a" }),
  ).click();
  await visible(page.getByRole("button", { name: "Bloquear" })).click();
  const blockDialog = page.getByRole("dialog", {
    name: "Bloquear Pessoa bloq-a?",
  });
  await blockDialog.getByRole("button", { name: "Sim, bloquear" }).click();
  await page.waitForURL("**/feed");
  await expect(
    visible(
      page.getByText(
        "Ainda não há visitas de quem você segue",
      ),
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Visitas de quem você segue" }),
  ).toHaveCount(0);

  // O perfil de A some para B, como se não existisse.
  await page.goto(`/perfil/${usernameA}`);
  await expect(
    visible(page.getByRole("heading", { name: "Página não encontrada" })),
  ).toBeVisible();

  // E B some para A: o seguidor foi embora e o perfil de B não abre.
  await pageA.goto("/perfil");
  await expect(
    visible(pageA.getByRole("link", { name: "0 seguidores" })),
  ).toBeVisible();
  await pageA.goto("/feed");
  await visible(pageA.getByLabel("Nome ou @")).fill("Pessoa bloq-b");
  await visible(pageA.getByRole("button", { name: "Buscar" })).click();
  await expect(
    visible(pageA.getByText('Ninguém com "Pessoa bloq-b".')),
  ).toBeVisible();
  await contextA.close();

  // B desbloqueia nas Configurações: o perfil volta, mas sem o seguir.
  await goTo(page, "/configuracoes");
  const blocked = visible(
    page.getByRole("region", { name: "Pessoas bloqueadas" }),
  );
  await expect(blocked).toContainText("Pessoa bloq-a");
  await blocked.getByRole("button", { name: "Desbloquear" }).click();
  await expect(blocked).toContainText("Pessoa bloq-a foi desbloqueado.");
  await expect(blocked).toContainText("Você não bloqueou ninguém.");
  await page.goto(`/perfil/${usernameA}`);
  await expect(
    visible(page.getByRole("button", { name: "Seguir", exact: true })),
  ).toBeVisible();
});

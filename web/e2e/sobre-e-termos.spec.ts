import { expect, test } from "@playwright/test";

import { runSql } from "./db";
import { goTo, newAccount, visible } from "./helpers";

// Fatia 10, Entrega 1: as páginas públicas (Sobre, Termos, Privacidade) abrem sem login, e abrir o
// mapa vira um evento no banco, que ninguém lê pela API.

test("Sobre, Termos e Privacidade abrem sem login e se ligam entre si", async ({
  page,
}) => {
  await page.goto("/sobre");
  await expect(
    visible(page.getByRole("heading", { name: "Sobre o Lugora" })),
  ).toBeVisible();
  await expect(
    visible(page.getByText("Overture Maps Foundation")).first(),
  ).toBeVisible();
  await expect(
    visible(page.getByRole("link", { name: "Ver as licenças" })),
  ).toBeVisible();
  await visible(page.getByRole("link", { name: "Termos de Uso" })).click();
  await page.waitForURL("**/termos");
  await expect(
    visible(page.getByRole("heading", { name: "Termos de Uso" })),
  ).toBeVisible();
  await expect(visible(page.getByText("Só maiores de 18 anos."))).toBeVisible();
  await visible(
    page.getByRole("link", { name: "Política de Privacidade" }),
  ).click();
  await page.waitForURL("**/privacidade");
  await expect(
    visible(page.getByRole("heading", { name: "Política de Privacidade" })),
  ).toBeVisible();
  await expect(visible(page.getByText(/Eventos de uso/))).toBeVisible();
});

test("abrir o mapa vira um evento, e nada fica ligado a quem não aceitou análises", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const email = await newAccount(page, "eventos");
  const userId = runSql(`select id from auth.users where email = '${email}';`);
  expect(userId).toBeTruthy();
  // O cadastro já é o primeiro evento. Sem o consentimento de análises, ele fica sem pessoa.
  expect(
    runSql(`select count(*) from public.events where user_id = '${userId}';`),
  ).toBe("0");
  const before = Number(
    runSql("select count(*) from public.events where name = 'map_viewed';"),
  );

  await goTo(page, "/mapa");
  await expect
    .poll(
      () =>
        Number(
          runSql(
            "select count(*) from public.events where name = 'map_viewed';",
          ),
        ),
      {
        timeout: 15_000,
      },
    )
    .toBeGreaterThan(before);
});

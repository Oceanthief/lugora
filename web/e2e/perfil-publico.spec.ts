import { expect, test, type Page } from "@playwright/test";

import {
  chooseChip,
  choosePlace,
  completeSignup,
  goTo,
  newAccount,
  newEmail,
  profileNumber,
  signIn,
  signOut,
  visible,
} from "./helpers";

// Fatia 8, Entrega 2: o perfil de outra pessoa mostra só o que ela pode ver (seção 9.3).

/**
 * Registra uma visita e volta ao estado "Visita salva". O Registrar fica
 * guardado na memória: se o painel da visita anterior ainda estiver aberto,
 * "Registrar outra visita" devolve o formulário.
 */
async function registerVisit(page: Page, query: string, name: string, visibility?: string) {
  await goTo(page, "/registrar");
  const again = page.getByRole("button", { name: "Registrar outra visita" });
  await expect(page.getByLabel("Lugar", { exact: true }).or(again).first()).toBeVisible();
  if (await again.isVisible()) await again.click();
  await choosePlace(page, query, name);
  await chooseChip(page, "4,0");
  if (visibility) await chooseChip(page, visibility);
  await visible(page.getByRole("button", { name: "Salvar visita" })).click();
  return page.getByRole("region", { name: "Visita salva" });
}

test("outra pessoa vê só as visitas públicas já publicadas, sem a cidade de residência; a dona vê a própria visão pública", async ({ page }) => {
  // A: uma visita pública, publicada agora, e uma "só eu".
  await newAccount(page, "publico-a");
  const saved = await registerVisit(page, "lanchonete teste e2e", "Lanchonete Teste E2E");
  await saved.getByRole("button", { name: "Publicar agora" }).click();
  await saved.getByRole("button", { name: "Sim, publicar agora" }).click();
  await expect(saved).toContainText("Já aparece para os outros.");
  await registerVisit(page, "padaria teste e2e", "Padaria Teste E2E", "Só eu");
  await expect(page.getByRole("region", { name: "Visita salva" })).toBeVisible();

  // No próprio perfil, tudo conta.
  await goTo(page, "/perfil");
  await expect(profileNumber(page, "Lugares")).toHaveText("2");
  const username = (await visible(page.getByText(/^@e2e_/)).first().textContent())?.replace("@", "").trim();
  expect(username).toBeTruthy();

  // "Ver como os outros veem": a visão de uma desconhecida, com a faixa que explica.
  await visible(page.getByRole("link", { name: "Ver como os outros veem" })).click();
  await page.waitForURL(`**/perfil/${username}`);
  await expect(visible(page.getByText("É assim que os outros veem o seu perfil."))).toBeVisible();
  await expect(profileNumber(page, "Lugares")).toHaveText("1");
  await expect(profileNumber(page, "Visitas")).toHaveText("1");
  // Só o que está visível: o Next guarda a página anterior (o meu perfil) escondida no DOM.
  await expect(visible(page.getByText(/^Mora em/))).toHaveCount(0);
  await expect(visible(page.getByText("Padaria Teste E2E"))).toHaveCount(0);
  await visible(page.getByRole("link", { name: "Voltar ao meu perfil" })).click();
  await page.waitForURL(/\/perfil$/);

  // B abre o perfil de A.
  await signOut(page);
  await visible(page.locator('a[href="/entrar"]')).first().click();
  await signIn(page, newEmail("publico-b"), "/cadastro");
  await completeSignup(page, "publico-b");
  await page.goto(`/perfil/${username}`);

  await expect(visible(page.getByRole("heading", { name: "Pessoa publico-a", level: 1 }))).toBeVisible();
  // Teste de aceitação 1 e 9.3: a visita "só eu" não conta, e a cidade de residência não aparece.
  await expect(profileNumber(page, "Lugares")).toHaveText("1");
  await expect(profileNumber(page, "Visitas")).toHaveText("1");
  await expect(profileNumber(page, "Cidades")).toHaveText("1");
  await expect(page.getByText(/^Mora em/)).toHaveCount(0);
  await expect(page.getByText("É assim que os outros veem o seu perfil.")).toHaveCount(0);
  // Teste de aceitação 7: o mapa é de cidades; nenhum lugar aparece nele, nem na lista. O Diário
  // (Entrega 3) mostra a visita pública, e só ela.
  const mapSection = page.locator('section[aria-labelledby="public-map"]');
  await expect(visible(page.getByRole("heading", { name: "Cidades no mapa" }))).toBeVisible();
  await expect(visible(mapSection.getByText("Juiz de Fora, MG"))).toBeVisible();
  await expect(mapSection.getByText("Lanchonete Teste E2E")).toHaveCount(0);
  await expect(visible(page.getByRole("region", { name: "Diário" })).getByText("Lanchonete Teste E2E")).toBeVisible();
  await expect(page.getByText("Padaria Teste E2E")).toHaveCount(0);
  await expect(visible(page.getByText("Aparece a partir de 10 visitas que você possa ver."))).toBeVisible();

  // Um @ que não existe.
  await page.goto("/perfil/ninguem_e2e");
  await expect(visible(page.getByRole("heading", { name: "Página não encontrada" }))).toBeVisible();
});

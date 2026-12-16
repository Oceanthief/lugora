import { expect, type Locator, type Page, test } from "@playwright/test";

import { runSql } from "./db";
import { chooseChip, choosePlace, goTo, newAccount, placeField, signIn, signOut, visible } from "./helpers";

const PLACE = "Boteco Teste E2E";

/** O teste fecha o lugar e corrige a categoria: volta tudo antes de cada tentativa. */
test.beforeEach(() => {
  runSql(`
    delete from public.place_flags where place_id = (select id from public.places where gers_id = 'e2e-boteco');
    update public.places set status = 'active', category_override = null where gers_id = 'e2e-boteco';
  `);
});

/** Três visitas, o mínimo para avisar: uma no boteco e duas na padaria. */
function addThreeVisits(email: string) {
  runSql(`
    insert into public.visits (user_id, place_id, visited_on, rating, visibility)
    select person.id, place.id, current_date - visit.days, 4, 'public'
    from (values ('e2e-boteco', 1), ('e2e-padaria', 2), ('e2e-padaria', 3)) as visit (gers_id, days)
    join public.places as place on place.gers_id = visit.gers_id
    join auth.users as person on person.email = '${email}';
  `);
}

/** Abre "Informar problema", escolhe e manda. */
async function report(page: Page, scope: Locator, kind: string, category?: string) {
  const open = scope.getByRole("button", { name: /^Informar problema/ });
  if ((await open.getAttribute("aria-expanded")) === "false") await open.click();
  await chooseChip(page, kind);
  if (category) await scope.getByLabel("Qual é a categoria certa?").selectOption({ label: category });
  await scope.getByRole("button", { name: "Enviar aviso" }).click();
}

// Fatia 5, Entrega 2 (D2 e D3).
test("dois avisos corrigem a categoria e fecham o lugar, que fica no histórico com o selo", async ({ page }) => {
  const emailA = await newAccount(page, "aviso");
  await goTo(page, "/registrar");
  await choosePlace(page, "boteco teste", PLACE);
  const visitForm = visible(page.locator("form"));

  // Sem 3 visitas, o banco recusa. O aviso não envia o formulário da visita.
  await report(page, visitForm, "Fechou de vez");
  await expect(visitForm).toContainText("você precisa ter registrado pelo menos 3 visitas");
  await expect(visitForm).not.toContainText("Dê uma nota");
  addThreeVisits(emailA);

  // "Categoria errada" pede a certa.
  await chooseChip(page, "Categoria errada");
  await visitForm.getByRole("button", { name: "Enviar aviso" }).click();
  await expect(visitForm).toContainText("Escolha a categoria certa.");
  await report(page, visitForm, "Categoria errada", "Café");
  await expect(visitForm).toContainText("O lugar já está nesta categoria.");
  await report(page, visitForm, "Categoria errada", "Bar");
  await expect(visitForm).toContainText("Quando outra pessoa sugerir a mesma categoria, ela muda.");

  // O mesmo botão no Quero ir, que lembra o que a pessoa já avisou.
  await goTo(page, "/quero-ir");
  const addForm = visible(page.getByRole("form", { name: "Adicionar lugar" }));
  await addForm.getByLabel("Lugar", { exact: true }).fill("boteco teste");
  await addForm.getByRole("button", { name: new RegExp(PLACE) }).first().click();
  await addForm.getByRole("button", { name: "Salvar no Quero ir" }).click();
  const wanted = visible(page.getByRole("list", { name: "Sua lista" })).getByRole("listitem").filter({ hasText: PLACE });
  await expect(wanted).toContainText("Você avisou: categoria errada.");
  await report(page, wanted, "Fechou de vez");
  await expect(wanted).toContainText("Quando outra pessoa confirmar, o lugar sai da busca.");
  await expect(wanted).not.toContainText("Fechado");
  await signOut(page);

  // Aceite: o aviso de outra pessoa completa os dois.
  addThreeVisits(await newAccount(page, "aviso-outra"));
  await goTo(page, "/registrar");
  await choosePlace(page, "boteco teste", PLACE);
  await report(page, visitForm, "Categoria errada", "Bar");
  await expect(visitForm).toContainText("A categoria do lugar mudou para Bar.");
  await report(page, visitForm, "Fechou de vez");
  await expect(visitForm).toContainText("O lugar foi marcado como fechado e saiu da busca.");
  await expect(visitForm.getByRole("button", { name: /^Informar problema/ })).toHaveCount(0);

  await visible(page.getByRole("button", { name: "Trocar" })).click();
  await placeField(page).fill("boteco teste");
  await expect(visitForm).toContainText(/lugares? encontrado|Nenhum lugar encontrado/);
  await expect(visitForm.getByRole("button", { name: new RegExp(PLACE) })).toHaveCount(0);
  await signOut(page);

  // Aceite: ele continua na lista e no mapa de quem já tinha, com o selo e a categoria nova.
  await signIn(page, emailA, "/perfil");
  await goTo(page, "/quero-ir");
  await expect(wanted).toContainText("Fechado");
  await expect(wanted).toContainText("Bar em Juiz de Fora");
  await expect(wanted.getByRole("button", { name: /^Informar problema/ })).toHaveCount(0);
  await goTo(page, "/mapa");
  await visible(page.getByRole("button", { name: "Ver lista" })).click();
  const history = visible(page.getByRole("listitem").filter({ hasText: PLACE }));
  await expect(history).toContainText("Fechado");
  await expect(visible(page.getByRole("listitem").filter({ hasText: "Padaria Teste E2E" }))).not.toContainText("Fechado");
});

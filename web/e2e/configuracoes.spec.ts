import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { runSql } from "./db";
import { chooseChip, choosePlace, goTo, newAccount, visible } from "./helpers";

// Fatia 8, Entrega 1: Configurações e os direitos da LGPD (seção 9.1). A foto de exemplo é a mesma
// dos testes de fotos, sintética (scripts/gerar-foto-de-teste.mjs).
const FIXTURE = join(process.cwd(), "test", "fixtures", "foto-com-gps.jpg");

function userIdOf(email: string): string {
  return runSql(`select id from auth.users where email = '${email}';`);
}

async function openSettings(page: Page) {
  await goTo(page, "/perfil");
  await visible(page.getByRole("link", { name: "Configurações" })).click();
  await page.waitForURL("**/configuracoes");
  await expect(
    visible(page.getByRole("heading", { name: "Configurações", level: 1 })),
  ).toBeVisible();
}

/** Uma visita com foto, para o arquivo exportado e a exclusão terem o que levar. */
async function registerVisitWithPhoto(page: Page) {
  await goTo(page, "/registrar");
  await choosePlace(page, "lanchonete teste e2e", "Lanchonete Teste E2E");
  await page.getByTestId("photo-input").first().setInputFiles(FIXTURE);
  await expect(
    visible(page.getByRole("img", { name: "Foto 1" })),
  ).toBeVisible();
  await chooseChip(page, "3,5");
  await visible(page.getByRole("button", { name: "Salvar visita" })).click();
  await expect(
    page.getByRole("region", { name: "Visita salva" }),
  ).toContainText("Foto salva.");
}

test.describe("configurações", () => {
  test("muda o nome, a visibilidade padrão e o consentimento de localização", async ({
    page,
  }) => {
    const email = await newAccount(page, "config", { allowLocation: true });
    const userId = userIdOf(email);
    // O Registrar aberto antes fica guardado na memória: na volta, ele precisa mostrar as escolhas novas.
    await goTo(page, "/registrar");
    await expect(
      visible(page.getByRole("radio", { name: "Pública" })),
    ).toBeChecked();
    await expect(
      visible(page.getByRole("button", { name: "Usar minha localização" })),
    ).toBeVisible();
    await openSettings(page);

    // O nome muda; o @ e a cidade, não (decisão de 15/12/2026).
    await expect(
      visible(page.getByText(/não mudam depois do cadastro/)),
    ).toContainText("Juiz de Fora, MG");
    await visible(page.getByLabel("Nome", { exact: true })).fill("   ");
    await visible(page.getByRole("button", { name: "Salvar nome" })).click();
    await expect(visible(page.getByText("Digite o seu nome."))).toBeVisible();
    await visible(page.getByLabel("Nome", { exact: true })).fill(
      "Nome Novo E2E",
    );
    await visible(page.getByRole("button", { name: "Salvar nome" })).click();
    await expect(visible(page.getByText("Nome salvo."))).toBeVisible();
    expect(
      runSql(`select name from public.profiles where id = '${userId}';`),
    ).toBe("Nome Novo E2E");

    // As visitas novas nascem "Só eu".
    await chooseChip(page, "Só eu");
    await expect(
      visible(page.getByText("Salvo.", { exact: true })),
    ).toBeVisible();
    expect(
      runSql(
        `select default_visibility from public.profiles_private where user_id = '${userId}';`,
      ),
    ).toBe("private");

    // Retirar o consentimento de localização: vale a resposta mais recente, a que o banco confere.
    const location = visible(page.getByLabel(/Localização precisa/));
    await expect(location).toBeChecked();
    await location.uncheck();
    // O "Salvo." da visibilidade, logo acima, continua na tela: espera o banco, não a mensagem.
    await expect
      .poll(() =>
        runSql(
          `select granted from public.consents where user_id = '${userId}' and purpose = 'precise_location'
           order by created_at desc limit 1;`,
        ),
      )
      .toBe("f");

    // Sem recarregar: o perfil mostra o nome novo, e o Registrar guardado na memória já vem com
    // "Só eu" e sem o botão da localização.
    await visible(page.getByRole("link", { name: "Voltar ao perfil" })).click();
    await page.waitForURL(/\/perfil$/);
    await expect(
      visible(page.getByRole("heading", { name: "Nome Novo E2E", level: 1 })),
    ).toBeVisible();
    await goTo(page, "/registrar");
    await expect(
      visible(page.getByRole("radio", { name: "Só eu" })),
    ).toBeChecked();
    await expect(
      visible(page.getByRole("button", { name: "Usar minha localização" })),
    ).toHaveCount(0);

    // Depois de recarregar, as Configurações mostram o que ficou gravado.
    await openSettings(page);
    await page.reload();
    await expect(visible(page.getByLabel("Nome", { exact: true }))).toHaveValue(
      "Nome Novo E2E",
    );
    await expect(
      visible(page.getByRole("radio", { name: "Só eu" })),
    ).toBeChecked();
    await expect(
      visible(page.getByLabel(/Localização precisa/)),
    ).not.toBeChecked();
  });

  test("exporta os dados num arquivo, com a visita e o link da foto", async ({
    page,
  }) => {
    const email = await newAccount(page, "exportar");
    await registerVisitWithPhoto(page);
    await openSettings(page);

    const downloading = page.waitForEvent("download");
    await visible(
      page.getByRole("link", { name: "Baixar meus dados" }),
    ).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(
      /^lugora-meus-dados-\d{4}-\d{2}-\d{2}\.json$/,
    );

    const data = JSON.parse(
      readFileSync((await download.path()) ?? "", "utf8"),
    );
    expect(data.account.email).toBe(email);
    expect(data.profile.name).toBe("Pessoa exportar");
    expect(data.private_profile.home_city.name).toBe("Juiz de Fora");
    expect(data.visits).toHaveLength(1);
    expect(data.visits[0].place.name).toBe("Lanchonete Teste E2E");
    expect(data.visits[0].rating).toBe(3.5);
    expect(data.consents.length).toBeGreaterThan(0);

    // A foto vem como um link temporário, que abre a imagem.
    expect(data.photos).toHaveLength(1);
    expect(data.photos[0].url).toContain("/storage/v1/object/sign/photos/");
    const image = await page.request.get(data.photos[0].url);
    expect(image.ok()).toBe(true);
    expect(image.headers()["content-type"]).toContain("image/webp");
  });

  test("exclui a conta só com o @ certo, e nada dela fica", async ({
    page,
  }) => {
    const email = await newAccount(page, "excluir");
    const userId = userIdOf(email);
    const username = runSql(
      `select username from public.profiles where id = '${userId}';`,
    );
    await registerVisitWithPhoto(page);
    expect(
      runSql(
        `select count(*) from storage.objects where bucket_id = 'photos' and owner_id = '${userId}';`,
      ),
    ).toBe("2");
    await openSettings(page);

    await visible(
      page.getByRole("button", { name: "Excluir minha conta" }),
    ).click();
    const confirmation = visible(
      page.getByLabel(/Para confirmar, digite o seu nome de usuário/),
    );
    await confirmation.fill("outra_pessoa");
    await visible(
      page.getByRole("button", { name: "Excluir para sempre" }),
    ).click();
    // O aviso de erro, e não o do Next que anuncia a troca de página (também um "alert").
    await expect(visible(page.locator("#delete-error"))).toHaveText(
      "O nome de usuário não confere.",
    );
    expect(
      runSql(`select count(*) from auth.users where id = '${userId}';`),
    ).toBe("1");

    // Com ou sem o @, e sem diferença de maiúsculas.
    await confirmation.fill(`@${username.toUpperCase()}`);
    await visible(
      page.getByRole("button", { name: "Excluir para sempre" }),
    ).click();
    await page.waitForURL("**/conta-excluida", { timeout: 60_000 });
    await expect(
      page.getByRole("heading", { name: "Conta excluída" }),
    ).toBeVisible();

    // Nada da conta fica: nem o login, nem as linhas, nem os arquivos das fotos.
    expect(
      runSql(
        `select (select count(*) from auth.users where id = '${userId}')
           + (select count(*) from public.profiles where id = '${userId}')
           + (select count(*) from public.profiles_private where user_id = '${userId}')
           + (select count(*) from public.consents where user_id = '${userId}')
           + (select count(*) from public.visits where user_id = '${userId}')
           + (select count(*) from public.photos where user_id = '${userId}')
           + (select count(*) from storage.objects where bucket_id = 'photos' and owner_id = '${userId}');`,
      ),
    ).toBe("0");

    // A sessão saiu do navegador: o perfil pede para entrar.
    await page.goto("/perfil");
    await expect(
      visible(
        page.getByRole("heading", { name: "Entre para ver o seu perfil" }),
      ),
    ).toBeVisible();
  });
});

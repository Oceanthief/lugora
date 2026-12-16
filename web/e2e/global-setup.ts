import { readFixture, runSql } from "./db";

/** Antes de tudo: os lugares em que os testes registram visitas e as cidades que eles marcam, fictícios. */
export default function globalSetup() {
  try {
    runSql(readFixture("e2e_places.sql"));
    runSql(readFixture("e2e_cities.sql"));
  } catch (error) {
    throw new Error(
      "Não consegui preparar o banco local. Abra o Docker e rode `npx supabase start` na raiz do projeto.",
      { cause: error },
    );
  }
}

import { describe, expect, it } from "vitest";

import { countryName } from "./country-name";

describe("countryName", () => {
  it("usa o nome em português, não o da base de mapas", () => {
    expect(countryName("BR", "Brasil")).toBe("Brasil");
    expect(countryName("JP", "日本")).toBe("Japão");
    expect(countryName("US", "Estados Unidos da América")).toBe("EUA");
  });

  it("dá nome em português às áreas em disputa, com o aviso", () => {
    expect(countryName("XW", "الضفة الغربية")).toBe("Cisjordânia (área em disputa)");
    expect(countryName("XG", "Faixa de Gaza")).toBe("Faixa de Gaza (área em disputa)");
  });

  it("o Kosovo e os territórios com código X não ganham o aviso", () => {
    expect(countryName("XK", "Kosovo")).toBe("Kosovo");
    expect(countryName("XS", "Saba")).toBe("Saba");
    expect(countryName("PR", "Porto Rico")).toBe("Porto Rico");
  });

  it("cai no nome do banco quando o código não é conhecido", () => {
    expect(countryName("XQ", "Nome do banco")).toBe("Nome do banco (área em disputa)");
    expect(countryName("?", "Nome do banco")).toBe("Nome do banco");
  });
});

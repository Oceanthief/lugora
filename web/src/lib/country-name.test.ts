import { describe, expect, it } from "vitest";

import { countryName } from "./country-name";

describe("countryName", () => {
  it("usa o nome em português, não o da base de mapas", () => {
    expect(countryName("BR", "Brasil")).toBe("Brasil");
    expect(countryName("JP", "日本")).toBe("Japão");
    expect(countryName("US", "Estados Unidos da América")).toBe("EUA");
  });

  it("dá nome em português às áreas que só existem na base de mapas", () => {
    expect(countryName("XW", "الضفة الغربية")).toBe("Cisjordânia");
    expect(countryName("XG", "Faixa de Gaza")).toBe("Faixa de Gaza");
  });

  it("cai no nome do banco quando o código não é conhecido", () => {
    expect(countryName("XQ", "Nome do banco")).toBe("Nome do banco");
    expect(countryName("?", "Nome do banco")).toBe("Nome do banco");
  });
});

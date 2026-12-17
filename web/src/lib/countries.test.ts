import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { COUNTRIES_URL, isDisputedArea } from "./countries";

describe("isDisputedArea", () => {
  it("separa as áreas em disputa", () => {
    for (const code of ["XW", "XG", "XH", "XY"]) expect(isDisputedArea(code), code).toBe(true);
  });

  it("o Kosovo e os territórios com código X contam como país", () => {
    for (const code of ["XK", "XE", "XJ", "XS"]) expect(isDisputedArea(code), code).toBe(false);
  });

  it("países e territórios de código comum contam", () => {
    for (const code of ["BR", "PT", "TW", "PR", "GL", "HK"]) expect(isDisputedArea(code), code).toBe(false);
  });
});

// O arquivo é gerado pelo pipeline (gerar_mapa_paises.py). Estes testes ligam o que o pipeline
// decidiu ao que o app conta: um país que o mapa pinta tem que contar no perfil, e o contrário.
describe("arquivo dos contornos dos países", () => {
  const path = fileURLToPath(new URL(`../../public${COUNTRIES_URL}`, import.meta.url));
  const collection = JSON.parse(readFileSync(path, "utf8")) as {
    type: string;
    attribution: string;
    license: string;
    features: { properties: { code: string }; geometry: { type: string } }[];
  };
  const codes = collection.features.map((feature) => feature.properties.code);

  it("tem um contorno por país ou território, com o crédito e a licença da fonte", () => {
    expect(collection.type).toBe("FeatureCollection");
    expect(collection.attribution).toContain("OpenStreetMap");
    expect(collection.attribution).toContain("Overture");
    expect(collection.license).toBe("ODbL-1.0");
    expect(new Set(codes).size).toBe(codes.length);
    for (const feature of collection.features) {
      expect(feature.properties.code).toMatch(/^[A-Z]{2}$/);
      expect(feature.geometry.type).toBe("MultiPolygon");
    }
  });

  it("traz os territórios e o Kosovo, e deixa de fora as áreas em disputa", () => {
    for (const code of ["BR", "PT", "AR", "PR", "GL", "HK", "AW", "XK", "XE", "XJ", "XS"]) expect(codes, code).toContain(code);
    expect(codes.filter(isDisputedArea)).toEqual([]);
  });

  it("todo código X do arquivo conta como país", () => {
    // Se o Overture criar outro território com código X, este teste avisa: ele entra em X_CODES_THAT_COUNT.
    expect(codes.filter((code) => code.startsWith("X")).sort()).toEqual(["XE", "XJ", "XK", "XS"]);
  });

  it("é leve para o celular", () => {
    expect(statSync(path).size).toBeLessThan(600 * 1024);
  });
});

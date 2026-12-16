import { describe, expect, it } from "vitest";

import { isNewPlaceCategory, isSensitiveCategory, newPlaceCategoryGroups, placeCategories } from "./categories";
import {
  cleanPlaceName,
  NEW_PLACE_MIN_ZOOM,
  parseNewPlace,
  validateNewPlace,
  verifiablePosition,
  type NewPlace,
} from "./new-place";

const view = { zoom: 16 };
const valid: NewPlace = {
  name: "Bar Teste",
  category: "bar",
  position: { latitude: -21.76, longitude: -43.35 },
  device: { latitude: -21.7601, longitude: -43.35 },
};

describe("o nome", () => {
  it("perde os espaços repetidos e das pontas", () => {
    expect(cleanPlaceName("  Bar   do  Zé ")).toBe("Bar do Zé");
  });

  it.each(["Bar do Zé", "24", "Água & Cia.", "a".repeat(100)])("aceita %s", (name) => {
    expect(validateNewPlace(name, "bar", view)).toEqual({});
  });

  it.each([
    ["vazio", "   ", "nameRequired"],
    ["só com pontuação", "!!!", "nameInvalid"],
    ["com uma letra só", "A", "nameInvalid"],
    ["longo demais", "a".repeat(101), "nameInvalid"],
    ["com um caractere que inverte o texto", "Bar \u202Eabc", "nameInvalid"],
  ])("recusa %s", (_, name, error) => {
    expect(validateNewPlace(name, "bar", view).name).toBe(error);
  });
});

describe("a categoria e o ponto", () => {
  it("exige os três campos", () => {
    expect(validateNewPlace("", "", null)).toEqual({
      name: "nameRequired",
      category: "categoryRequired",
      position: "positionRequired",
    });
  });

  it("pede para aproximar o mapa quando ele está longe", () => {
    expect(validateNewPlace("Bar Teste", "bar", { zoom: NEW_PLACE_MIN_ZOOM - 0.1 }).position).toBe("zoomRequired");
  });

  it("oferece todas as categorias do app, menos residencial, sem repetir", () => {
    const offered = Object.values(newPlaceCategoryGroups).flat().sort();
    expect(offered).toEqual(placeCategories.filter((category) => category !== "residential").sort());
    expect(isNewPlaceCategory("residential")).toBe(false);
  });

  it("marca religião e saúde como sensíveis", () => {
    expect(isSensitiveCategory("hospital")).toBe(true);
    expect(isSensitiveCategory("place_of_worship")).toBe(true);
    expect(isSensitiveCategory("bar")).toBe(false);
  });
});

describe("verifiablePosition", () => {
  it("vale quando a margem de erro é de até 100 m", () => {
    expect(verifiablePosition({ latitude: 1, longitude: 2, accuracy: 100 })).toEqual({ latitude: 1, longitude: 2 });
  });

  it("não vale quando o aparelho não sabe bem onde está, nem sem posição", () => {
    expect(verifiablePosition({ latitude: 1, longitude: 2, accuracy: 5_000 })).toBeNull();
    expect(verifiablePosition({ latitude: 1, longitude: 2, accuracy: Number.NaN })).toBeNull();
    expect(verifiablePosition(null)).toBeNull();
  });
});

describe("parseNewPlace", () => {
  it("aceita o que a tela manda, com o nome limpo", () => {
    expect(parseNewPlace({ ...valid, name: " Bar  Teste " })).toEqual(valid);
    expect(parseNewPlace({ ...valid, device: null })?.device).toBeNull();
  });

  it.each([
    ["sem objeto", null],
    ["nome que não é texto", { ...valid, name: 10 }],
    ["nome inválido", { ...valid, name: "!" }],
    ["categoria inventada", { ...valid, category: "boate" }],
    ["sem posição", { ...valid, position: null }],
    ["posição impossível", { ...valid, position: { latitude: 999, longitude: 0 } }],
    ["posição em texto", { ...valid, position: { latitude: "-21", longitude: "-43" } }],
    ["posição do aparelho impossível", { ...valid, device: { latitude: 0, longitude: 999 } }],
    ["posição do aparelho ausente", { ...valid, device: undefined }],
  ])("recusa %s", (_, input) => {
    expect(parseNewPlace(input)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";

import { countryLayerStyle } from "./country-layer";
import { colors } from "./design-tokens";

const palette = colors.light;

describe("countryLayerStyle", () => {
  it("pinta só os países da aba, cada um com a cor da faixa ou a de Já estive", () => {
    const style = countryLayerStyle(
      [
        { code: "PT", level: 4 },
        { code: "AR", level: 0 },
        { code: "ES", level: 1 },
        { code: "FR", level: 1 },
      ],
      palette,
    );
    expect(style.filter).toEqual(["in", ["get", "code"], ["literal", ["PT", "AR", "ES", "FR"]]]);
    expect(style.fillColor).toEqual([
      "match",
      ["get", "code"],
      ["AR"],
      palette.marked,
      ["ES", "FR"],
      palette["level-1"],
      ["PT"],
      palette["level-4"],
      palette.marked,
    ]);
  });

  it("sem país, não pinta nenhum (Minha cidade)", () => {
    const style = countryLayerStyle([], palette);
    expect(style.filter).toEqual(["in", ["get", "code"], ["literal", []]]);
    expect(style.fillColor).toBe(palette.marked);
  });

  it("usa as cores do tema escuro no escuro", () => {
    const style = countryLayerStyle([{ code: "PT", level: 2 }], colors.dark);
    expect(style.fillColor).toEqual(["match", ["get", "code"], ["PT"], colors.dark["level-2"], colors.dark.marked]);
  });
});

import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { simulateColorVision, type ColorVision } from "./color-vision";
import { contrastRatio, MIN_TEXT_CONTRAST } from "./contrast";
import { colors, levelTextTokens, mapBackgrounds, tokensCss, type ColorToken, type Theme } from "./design-tokens";

const themes: Theme[] = ["light", "dark"];

/** Pares de texto sobre fundo que aparecem no app. */
const textPairs: [ColorToken, ColorToken][] = [
  ["ink", "canvas"],
  ["ink", "surface"],
  ["ink-muted", "canvas"],
  ["ink-muted", "surface"],
  ["on-accent", "accent"],
  ["on-glow", "glow"],
  ["accent", "canvas"],
  ["accent", "surface"],
  ["danger", "canvas"],
  ["danger", "surface"],
];

/** Diferença mínima entre faixas vizinhas do mapa (razão de contraste). */
const MIN_LEVEL_STEP = 1.5;
const visions: (ColorVision | "normal")[] = ["normal", "protanopia", "deuteranopia", "tritanopia", "achromatopsia"];

describe("contraste dos tokens (seção 13: texto com pelo menos 4,5:1)", () => {
  for (const theme of themes) {
    for (const [fg, bg] of textPairs) {
      it(`${theme}: ${fg} sobre ${bg}`, () => {
        expect(contrastRatio(colors[theme][fg], colors[theme][bg])).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      });
    }
  }

});

describe("mapa (seção 7.4): as cores seguem o tema, como o mapa base", () => {
  for (const theme of themes) {
    const levels = (["level-1", "level-2", "level-3", "level-4"] as const).map((token) => colors[theme][token]);

    it(`${theme}: o número de lugares se lê dentro do círculo de cada faixa`, () => {
      levels.forEach((level, index) => {
        const textColor = colors[theme][levelTextTokens[theme][index]];
        expect(contrastRatio(textColor, level), `faixa ${index + 1}`).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      });
    });

    it(`${theme}: o contorno ink separa do mapa os círculos mais apagados (3:1, elemento gráfico)`, () => {
      for (const fill of [levels[0], colors[theme].marked]) {
        expect(contrastRatio(colors[theme].ink, fill), fill).toBeGreaterThanOrEqual(3);
      }
    });

    it(`${theme}: a cidade de Já estive é mais apagada que a faixa 1`, () => {
      const canvas = colors[theme].canvas;
      expect(contrastRatio(colors[theme].marked, canvas)).toBeLessThan(contrastRatio(levels[0], canvas));
    });

    it(`${theme}: o contorno ink separa do mapa base os países pintados, até o mais apagado (3:1)`, () => {
      // O país só com cidades marcadas quase some no fundo do mapa: quem o separa é o contorno.
      expect(contrastRatio(colors[theme].ink, mapBackgrounds[theme])).toBeGreaterThanOrEqual(3);
      for (const fill of [levels[0], colors[theme].marked]) {
        expect(contrastRatio(colors[theme].ink, fill), fill).toBeGreaterThanOrEqual(3);
      }
    });

    it(`${theme}: a pílula do lugar tem a nota legível e se destaca do mapa base (3:1)`, () => {
      expect(contrastRatio(colors[theme]["on-accent"], colors[theme].accent)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(contrastRatio(colors[theme].accent, mapBackgrounds[theme])).toBeGreaterThanOrEqual(3);
    });
  }
});

describe("faixas do mapa (seção 7.4: sequenciais e seguras para daltônicos)", () => {
  for (const theme of themes) {
    const levels = (["level-1", "level-2", "level-3", "level-4"] as const).map((token) => colors[theme][token]);

    for (const vision of visions) {
      it(`${theme}, visão ${vision}: cada faixa difere da vizinha`, () => {
        const seen = vision === "normal" ? levels : levels.map((level) => simulateColorVision(level, vision));
        for (let i = 1; i < seen.length; i++) {
          expect(contrastRatio(seen[i], seen[i - 1]), `faixa ${i} → ${i + 1}`).toBeGreaterThanOrEqual(MIN_LEVEL_STEP);
        }
      });
    }

    it(`${theme}: a luminosidade muda sempre no mesmo sentido`, () => {
      const steps = levels.slice(1).map((level, i) => contrastRatio(level, colors[theme].canvas) - contrastRatio(levels[i], colors[theme].canvas));
      // No claro, cada faixa contrasta mais com o fundo claro; no escuro, também (mais clara sobre fundo escuro).
      expect(steps.every((step) => step > 0)).toBe(true);
    });
  }
});

describe("tokensCss", () => {
  const css = tokensCss();

  it("declara todos os tokens nos dois temas", () => {
    for (const theme of themes) {
      for (const [token, value] of Object.entries(colors[theme])) {
        expect(css).toContain(`--lugora-${token}:${value}`);
      }
    }
  });

  it("deixa forçar um tema com data-theme e segue o aparelho por padrão", () => {
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain('[data-theme="light"]');
    expect(css).toContain("@media (prefers-color-scheme:dark)");
  });

  it("todo token vira classe do Tailwind em globals.css", () => {
    const globals = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
    for (const token of Object.keys(colors.light)) {
      expect(globals, token).toContain(`--color-${token}: var(--lugora-${token})`);
    }
  });
});

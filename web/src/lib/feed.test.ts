import { describe, expect, it } from "vitest";

import {
  feedLimit,
  hasMore,
  latestPlaces,
  pagesFromQuery,
  weeksFromDays,
} from "./feed";

describe("pagesFromQuery", () => {
  it("lê o número de páginas do endereço, a partir de 1", () => {
    expect(pagesFromQuery(undefined)).toBe(1);
    expect(pagesFromQuery("3")).toBe(3);
    expect(pagesFromQuery(["2", "9"])).toBe(2);
  });

  it("recusa lixo e limita o teto", () => {
    expect(pagesFromQuery("0")).toBe(1);
    expect(pagesFromQuery("-4")).toBe(1);
    expect(pagesFromQuery("abc")).toBe(1);
    expect(pagesFromQuery("999")).toBe(50);
  });
});

describe("feedLimit e hasMore", () => {
  it("pede páginas inteiras e sabe quando sobra", () => {
    expect(feedLimit(2, 20)).toBe(40);
    expect(hasMore(40, 40)).toBe(true);
    expect(hasMore(13, 40)).toBe(false);
  });
});

describe("latestPlaces", () => {
  it("ordena pela visita mais recente e corta", () => {
    const places = [
      { name: "B", lastVisitedOn: "2026-11-01" },
      { name: "A", lastVisitedOn: "2026-12-01" },
      { name: "C", lastVisitedOn: "2026-12-01" },
    ];
    expect(latestPlaces(places, 2).map((place) => place.name)).toEqual([
      "A",
      "C",
    ]);
  });
});

describe("weeksFromDays", () => {
  it("converte a janela para semanas", () => {
    expect(weeksFromDays(28)).toBe(4);
    expect(weeksFromDays(30)).toBe(5);
    expect(weeksFromDays(3)).toBe(1);
  });
});

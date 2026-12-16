import { describe, expect, it } from "vitest";

import { applyChange, cityPlace, isVisitedYear, sortCities, yearOptions, type MarkedCityItem } from "./marked-cities";

const city = (id: string, name: string, state: string | null, countryName: string): MarkedCityItem => ({
  id,
  name,
  state,
  countryName,
  visitedYear: null,
});

const tokyo = city("tokyo", "Tóquio", null, "Japão");
const paris = city("paris", "Paris", "Ilha de França", "França");
const parisTexas = city("paris-tx", "Paris", "Texas", "EUA");

describe("cityPlace", () => {
  it("mostra o estado e o país, ou só o país", () => {
    expect(cityPlace(paris)).toBe("Ilha de França, França");
    expect(cityPlace(tokyo)).toBe("Japão");
  });
});

describe("sortCities", () => {
  it("ordena pelo nome, sem ligar para acento, e depois pelo lugar", () => {
    const evora = city("evora", "Évora", "Évora", "Portugal");
    const florence = city("florenca", "Florença", "Toscana", "Itália");
    expect(sortCities([tokyo, parisTexas, florence, paris, evora]).map((item) => item.id)).toEqual([
      "evora",
      "florenca",
      "paris",
      "paris-tx",
      "tokyo",
    ]);
  });
});

describe("ano da cidade marcada", () => {
  it("aceita ficar sem ano, o ano atual e os passados", () => {
    expect(isVisitedYear(null, 2026)).toBe(true);
    expect(isVisitedYear(2026, 2026)).toBe(true);
    expect(isVisitedYear(1900, 2026)).toBe(true);
  });

  it("recusa ano futuro, antigo demais ou que não é um número inteiro", () => {
    for (const value of [2027, 1899, 2019.5, Number.NaN, "2019", undefined, {}]) {
      expect(isVisitedYear(value, 2026), String(value)).toBe(false);
    }
  });

  it("oferece do ano atual para trás", () => {
    const years = yearOptions(2026);
    expect(years[0]).toBe(2026);
    expect(years.at(-1)).toBe(1900);
    expect(years).toHaveLength(127);
  });
});

describe("applyChange", () => {
  it("marca em ordem alfabética, sem ano e sem repetir", () => {
    const marked = applyChange([tokyo], { type: "mark", city: paris });
    expect(marked.map((item) => item.id)).toEqual(["paris", "tokyo"]);
    expect(marked[0].visitedYear).toBeNull();
    expect(applyChange(marked, { type: "mark", city: paris })).toHaveLength(2);
  });

  it("muda o ano só da cidade escolhida", () => {
    const changed = applyChange([paris, tokyo], { type: "year", cityId: "tokyo", year: 2019 });
    expect(changed.map((item) => item.visitedYear)).toEqual([null, 2019]);
  });

  it("tira só a cidade escolhida", () => {
    expect(applyChange([paris, tokyo], { type: "unmark", cityId: "paris" })).toEqual([tokyo]);
  });
});

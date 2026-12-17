import { describe, expect, it } from "vitest";

import {
  DEFAULT_CITY_LEVELS,
  DEFAULT_COUNTRY_LEVELS,
  groupByCountry,
  isLevelList,
  levelFor,
  levelRanges,
  markedCitiesInTab,
  placesInTab,
  summarizeCities,
  summarizeCountries,
} from "./map-levels";

const juizDeFora = { id: "jf", name: "Juiz de Fora", state: "MG", countryCode: "BR", location: [-43.35, -21.76] as [number, number] };
const lisboa = { id: "lisboa", name: "Lisboa", state: null, countryCode: "PT", location: [-9.14, 38.72] as [number, number] };

describe("levelFor (faixas da seção 7.4)", () => {
  it.each([
    [0, 0],
    [1, 1],
    [2, 2],
    [5, 2],
    [6, 3],
    [15, 3],
    [16, 4],
    [200, 4],
  ])("%d lugares distintos ficam no nível %d", (places, level) => {
    expect(levelFor(places, DEFAULT_CITY_LEVELS)).toBe(level);
  });

  it("usa as faixas que vêm do banco", () => {
    expect(levelFor(3, [1, 3, 10, 50])).toBe(2);
  });
});

describe("levelRanges (legenda)", () => {
  it("monta os intervalos 1, 2 a 5, 6 a 15 e 16 ou mais", () => {
    expect(levelRanges(DEFAULT_CITY_LEVELS)).toEqual([
      [1, 1],
      [2, 5],
      [6, 15],
      [16, null],
    ]);
  });
});

describe("isLevelList", () => {
  it("aceita as faixas padrão", () => {
    expect(isLevelList([1, 2, 6, 16])).toBe(true);
  });

  it.each([
    ["fora de uma lista", "1,2,6,16"],
    ["com 3 faixas", [1, 2, 6]],
    ["fora de ordem", [1, 6, 2, 16]],
    ["com zero", [0, 2, 6, 16]],
    ["com fração", [1, 2.5, 6, 16]],
  ])("recusa %s", (_, value) => {
    expect(isLevelList(value)).toBe(false);
  });
});

describe("summarizeCities", () => {
  it("aceite: duas visitas ao mesmo lugar contam 1 lugar distinto", () => {
    // my_visited_places já devolve uma linha por lugar; mesmo que viessem duas, o lugar conta uma vez.
    const cities = summarizeCities(
      [
        { id: "santiago", city: juizDeFora },
        { id: "santiago", city: juizDeFora },
      ],
      DEFAULT_CITY_LEVELS,
    );
    expect(cities).toEqual([expect.objectContaining({ id: "jf", places: 1, level: 1 })]);
  });

  it("conta os lugares de cada cidade e ordena da maior para a menor", () => {
    const cities = summarizeCities(
      [
        { id: "a", city: lisboa },
        { id: "b", city: juizDeFora },
        { id: "c", city: juizDeFora },
      ],
      DEFAULT_CITY_LEVELS,
    );
    expect(cities.map(({ id, places, level }) => ({ id, places, level }))).toEqual([
      { id: "jf", places: 2, level: 2 },
      { id: "lisboa", places: 1, level: 1 },
    ]);
  });
});

describe("placesInTab", () => {
  const places = [
    { id: "casa", isResident: true },
    { id: "fora", isResident: false },
  ];

  it("Minha cidade mostra as visitas de quem morava na cidade", () => {
    expect(placesInTab(places, "home").map((place) => place.id)).toEqual(["casa"]);
  });

  it("Viagens mostra as visitas fora da cidade de residência", () => {
    expect(placesInTab(places, "trips").map((place) => place.id)).toEqual(["fora"]);
  });
});

describe("markedCitiesInTab", () => {
  const marked = [{ id: "jf" }, { id: "lisboa" }, { id: "porto" }];
  const idsIn = (tab: "home" | "trips", places: { city: typeof lisboa }[] = []) =>
    markedCitiesInTab(marked, places, "jf", tab).map((city) => city.id);

  it("a cidade onde a pessoa mora fica em Minha cidade, e as outras em Viagens", () => {
    expect(idsIn("home")).toEqual(["jf"]);
    expect(idsIn("trips")).toEqual(["lisboa", "porto"]);
  });

  it("a cidade que já tem lugar registrado aparece só com a cor da faixa", () => {
    expect(idsIn("trips", [{ city: lisboa }])).toEqual(["porto"]);
  });
});

describe("summarizeCountries (países da aba Viagens)", () => {
  const names = { BR: "Brasil", PT: "Portugal", AR: "Argentina", PR: "Porto Rico", XW: "Cisjordânia (área em disputa)" };
  const many = (count: number, city: typeof juizDeFora | typeof lisboa) => Array.from({ length: count }, (_, i) => ({ id: `${city.id}-${i}`, city }));

  it("usa as faixas dos países: 1, 2 a 10, 11 a 30, 31 ou mais", () => {
    expect(levelRanges(DEFAULT_COUNTRY_LEVELS)).toEqual([
      [1, 1],
      [2, 10],
      [11, 30],
      [31, null],
    ]);
  });

  it("conta os lugares distintos do país, e visita repetida não esquenta", () => {
    const places = [...many(10, juizDeFora), { id: "rio-1", city: { ...juizDeFora, id: "rio" } }, { id: "rio-1", city: { ...juizDeFora, id: "rio" } }];
    const [brazil] = summarizeCountries(places, ["BR"], names, DEFAULT_COUNTRY_LEVELS);
    expect(brazil).toEqual({ code: "BR", name: "Brasil", places: 11, level: 3 });
  });

  it("o país só com cidades marcadas fica no nível 0, e entra só quem está na aba", () => {
    const countries = summarizeCountries(many(31, lisboa), ["PT", "AR", "AR"], names, DEFAULT_COUNTRY_LEVELS);
    expect(countries).toEqual([
      { code: "PT", name: "Portugal", places: 31, level: 4 },
      { code: "AR", name: "Argentina", places: 0, level: 0 },
    ]);
  });

  it("território entra como país; área em disputa fica de fora", () => {
    const codes = summarizeCountries([], ["PR", "XW", "XK"], names, DEFAULT_COUNTRY_LEVELS).map((country) => country.code);
    // Sem lugares, a ordem é a do nome: "Porto Rico" antes de "XK" (o Kosovo, sem nome nesta lista).
    expect(codes).toEqual(["PR", "XK"]);
  });
});

describe("groupByCountry (lista da aba Viagens)", () => {
  const names = { BR: "Brasil", PT: "Portugal", XW: "Cisjordânia (área em disputa)" };
  const city = (id: string, countryCode: string) => ({ ...lisboa, id, countryCode, places: 1, level: 1 });

  it("junta cidades e cidades marcadas no país, e põe as áreas em disputa no fim, sem faixa", () => {
    const countries = summarizeCountries([{ id: "a", city: lisboa }], ["PT", "BR", "XW"], names, DEFAULT_COUNTRY_LEVELS);
    const groups = groupByCountry(
      countries,
      [city("lisboa", "PT")],
      [
        { id: "porto", countryCode: "PT" },
        { id: "jerusalem", countryCode: "XW" },
        { id: "recife", countryCode: "BR" },
      ],
      names,
    );
    expect(
      groups.map((group) => ({
        code: group.code,
        level: group.country?.level ?? null,
        cities: group.cities.map((item) => item.id),
        marked: group.markedCities.map((item) => item.id),
      })),
    ).toEqual([
      { code: "PT", level: 1, cities: ["lisboa"], marked: ["porto"] },
      { code: "BR", level: 0, cities: [], marked: ["recife"] },
      { code: "XW", level: null, cities: [], marked: ["jerusalem"] },
    ]);
    expect(groups[2].name).toBe("Cisjordânia (área em disputa)");
  });
});

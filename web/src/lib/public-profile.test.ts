import { describe, expect, it } from "vitest";

import {
  summarizePublicCities,
  summarizePublicCountries,
  toPublicProfile,
  usernameFromRoute,
  type PublicMapCity,
} from "./public-profile";

const casa: PublicMapCity = { id: "casa", name: "Cidade de Casa", state: "TT", countryCode: "ZZ", countryName: "Terra", location: [0.5, 0.5], places: 7 };
const distante: PublicMapCity = { id: "longe", name: "Cidade Distante", state: "TT", countryCode: "ZZ", countryName: "Terra", location: [2.5, 2.5], places: 1 };
const aldeia: PublicMapCity = { id: "aldeia", name: "Aldeia", state: null, countryCode: "XW", countryName: "Área", location: [10.5, 10.5], places: 2 };

describe("toPublicProfile", () => {
  it("só mostra a cidade de residência quando o banco a devolveu", () => {
    const row = { user_id: "u", name: "Pessoa A", username: "teste_a", countries: 1, cities: 2, places: 2, visits: 3, travel_visits: 1 };
    expect(toPublicProfile({ ...row, home_city_name: null, home_city_state: null }).homeCity).toBeNull();
    expect(toPublicProfile({ ...row, home_city_name: "Cidade de Casa", home_city_state: "TT" }).homeCity).toEqual({
      name: "Cidade de Casa",
      state: "TT",
    });
  });
});

describe("summarizePublicCities", () => {
  it("dá a faixa de cor pelos lugares distintos e ordena da cidade com mais lugares para a com menos", () => {
    const cities = summarizePublicCities([distante, casa, aldeia], [1, 2, 6, 16]);
    expect(cities.map((city) => [city.name, city.level])).toEqual([
      ["Cidade de Casa", 3],
      ["Aldeia", 2],
      ["Cidade Distante", 1],
    ]);
  });
});

describe("summarizePublicCountries", () => {
  it("soma as cidades de cada país e deixa a área em disputa de fora", () => {
    const countries = summarizePublicCountries([casa, distante, aldeia], { ZZ: "Terra de Teste" }, [1, 2, 11, 31]);
    expect(countries).toEqual([{ code: "ZZ", name: "Terra de Teste", places: 8, level: 2 }]);
  });

  it("usa o código quando não há nome", () => {
    expect(summarizePublicCountries([casa], {}, [1, 2, 11, 31])[0].name).toBe("ZZ");
  });
});

describe("usernameFromRoute", () => {
  it("aceita o @ com ou sem arroba, em qualquer caixa", () => {
    expect(usernameFromRoute("%40Teste_A")).toBe("teste_a");
    expect(usernameFromRoute("teste_a")).toBe("teste_a");
  });

  it("recusa o que não pode ser um @", () => {
    expect(usernameFromRoute("ab")).toBeNull();
    expect(usernameFromRoute("com espaco")).toBeNull();
    expect(usernameFromRoute("ja-estive")).toBeNull();
  });
});

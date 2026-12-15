import { describe, expect, it } from "vitest";

import { leftoverMetadata, matchPlace, slugify } from "./fotos-prototipos.mjs";

const places = [
  { id: "1", name: "Bohème Café" },
  { id: "2", name: "Cervejaria Barbante" },
  { id: "3", name: "Cervejaria Fothach" },
  { id: "4", name: "Café" },
];

describe("slugify", () => {
  it("tira acentos, maiúsculas e símbolos", () => {
    expect(slugify("Bohème Café")).toBe("boheme-cafe");
    expect(slugify("  Mr. Mix -- Milk Shakes ")).toBe("mr-mix-milk-shakes");
  });
});

describe("matchPlace", () => {
  it("acha pelo nome exato, sem ligar para acento e maiúscula", () => {
    expect(matchPlace("boheme cafe", places)).toEqual({ status: "ok", place: places[0] });
  });

  it("aceita o começo do nome quando só um lugar serve", () => {
    expect(matchPlace("Bohème", places)).toEqual({ status: "ok", place: places[0] });
  });

  it("prefere o nome exato a um começo", () => {
    expect(matchPlace("Café", places)).toEqual({ status: "ok", place: places[3] });
  });

  it("não escolhe quando o começo serve para mais de um lugar", () => {
    const match = matchPlace("Cervejaria", places);
    expect(match.status).toBe("ambiguous");
    expect(match.candidates.map((place) => place.id)).toEqual(["2", "3"]);
  });

  it("avisa quando nenhum lugar tem o nome", () => {
    expect(matchPlace("Praia de Copacabana", places)).toEqual({ status: "missing" });
    expect(matchPlace("---", places)).toEqual({ status: "missing" });
  });
});

describe("leftoverMetadata", () => {
  it("aponta o EXIF (onde fica o GPS) e os outros metadados que sobraram", () => {
    expect(leftoverMetadata({ width: 10, exif: Buffer.from("x"), icc: Buffer.from("y") })).toEqual(["exif", "icc"]);
  });

  it("passa um arquivo limpo", () => {
    expect(leftoverMetadata({ width: 10, height: 10, format: "webp" })).toEqual([]);
  });
});

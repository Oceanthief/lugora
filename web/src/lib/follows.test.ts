import { describe, expect, it } from "vitest";

import { isFollowState, normalizePeopleQuery, peopleQueryTerms } from "./follows";

describe("normalizePeopleQuery", () => {
  it("limpa o que o filtro da API interpretaria", () => {
    expect(normalizePeopleQuery("  maria, (silva)  ")).toBe("maria silva");
    expect(normalizePeopleQuery("joão*%")).toBe("joão");
  });

  it("exige pelo menos duas letras", () => {
    expect(normalizePeopleQuery("m")).toBeNull();
    expect(normalizePeopleQuery("   ")).toBeNull();
    expect(normalizePeopleQuery(undefined)).toBeNull();
    expect(normalizePeopleQuery(",,")).toBeNull();
  });

  it("corta textos longos", () => {
    expect(normalizePeopleQuery("a".repeat(100))).toHaveLength(40);
  });
});

describe("peopleQueryTerms", () => {
  it("com @ procura só pelo @", () => {
    expect(peopleQueryTerms("@Maria")).toEqual({ name: null, username: "maria" });
  });

  it("sem @ procura pelo nome e pelo @ aproximado", () => {
    expect(peopleQueryTerms("Maria Silva")).toEqual({ name: "Maria Silva", username: "maria_silva" });
  });
});

describe("isFollowState", () => {
  it("reconhece só os três estados", () => {
    expect(isFollowState("active")).toBe(true);
    expect(isFollowState("blocked")).toBe(false);
  });
});

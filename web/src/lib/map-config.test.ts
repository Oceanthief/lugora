import { describe, expect, it } from "vitest";

import { boundsOf, busiestStretch } from "./map-config";

describe("boundsOf", () => {
  it("devolve o retângulo [[oeste, sul], [leste, norte]] que contém os pontos", () => {
    expect(
      boundsOf([
        [-43.35, -21.76],
        [-43.43, -21.69],
        [-43.3, -21.81],
      ]),
    ).toEqual([
      [-43.43, -21.81],
      [-43.3, -21.69],
    ]);
  });

  it("devolve null sem pontos", () => {
    expect(boundsOf([])).toBeNull();
  });
});

describe("busiestStretch", () => {
  const juizDeFora = [-43.35, -21.76] as const;
  const newYork = [-74.01, 40.71] as const;
  const paris = [2.35, 48.86] as const;
  const tokyo = [139.69, 35.69] as const;

  it("fica com todos os pontos quando eles cabem na tela", () => {
    expect(busiestStretch([paris, juizDeFora, newYork], 120)).toEqual([newYork, juizDeFora, paris]);
  });

  it("quando não cabem, fica com o trecho que tem mais pontos", () => {
    expect(busiestStretch([tokyo, paris, juizDeFora, newYork], 120)).toEqual([newYork, juizDeFora, paris]);
    expect(busiestStretch([tokyo, newYork], 120)).toEqual([newYork]);
  });

  it("sem pontos, devolve uma lista vazia", () => {
    expect(busiestStretch([], 120)).toEqual([]);
  });
});

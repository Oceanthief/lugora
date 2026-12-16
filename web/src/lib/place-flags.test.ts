import { describe, expect, it } from "vitest";

import { strings } from "../content/pt-BR";

import { placeFlagErrorFromDatabase, placeFlagKinds, placeFlagOutcome, validatePlaceFlag } from "./place-flags";

describe("validatePlaceFlag", () => {
  it("aceita cada tipo de aviso", () => {
    for (const kind of placeFlagKinds) {
      expect(validatePlaceFlag(kind, kind === "wrong_category" ? "bar" : null)).toBeNull();
    }
  });

  it("recusa um tipo que não existe ou que não é texto", () => {
    for (const kind of [null, undefined, "", "closed", 1, {}, ["moved"]]) {
      expect(validatePlaceFlag(kind, null)).toBe("kindRequired");
    }
  });

  it("pede a categoria certa, e só aceita as que dá para escolher", () => {
    for (const category of ["", null, "residential", "inventada", { category: "bar" }]) {
      expect(validatePlaceFlag("wrong_category", category)).toBe("categoryRequired");
    }
  });
});

describe("placeFlagErrorFromDatabase", () => {
  it("traduz os códigos que a pessoa entende", () => {
    expect(placeFlagErrorFromDatabase("not_enough_visits")).toBe("notEnoughVisits");
    expect(placeFlagErrorFromDatabase("same_place_category")).toBe("sameCategory");
    expect(placeFlagErrorFromDatabase("invalid_place_category")).toBe("categoryRequired");
    expect(placeFlagErrorFromDatabase("place_not_found")).toBe("placeUnavailable");
    expect(placeFlagErrorFromDatabase("place_not_visitable")).toBe("placeUnavailable");
  });

  it("não mostra o resto", () => {
    for (const message of ["signup_required", "invalid_flag_kind", "permission denied", undefined]) {
      expect(placeFlagErrorFromDatabase(message)).toBeNull();
    }
  });
});

describe("placeFlagOutcome", () => {
  const open = { status: "active", category: "cafe" };

  it("diz quando o lugar fechou", () => {
    expect(placeFlagOutcome({ ...open, status: "closed" }, "closed_permanently", null)).toBe("closed");
    expect(placeFlagOutcome(open, "closed_permanently", null)).toBe("received");
  });

  it("diz quando a categoria mudou para a sugerida", () => {
    expect(placeFlagOutcome({ ...open, category: "bar" }, "wrong_category", "bar")).toBe("corrected");
    expect(placeFlagOutcome(open, "wrong_category", "bar")).toBe("received");
  });

  it("nos outros avisos, e sem o lugar, só diz que recebeu", () => {
    expect(placeFlagOutcome({ ...open, status: "closed" }, "moved", null)).toBe("received");
    expect(placeFlagOutcome(null, "wrong_category", "bar")).toBe("received");
    expect(placeFlagOutcome(null, "closed_permanently", null)).toBe("received");
  });
});

it("todo tipo de aviso tem nome e resposta em português", () => {
  expect(Object.keys(strings.placeFlags.kinds)).toEqual([...placeFlagKinds]);
  expect(Object.keys(strings.placeFlags.received)).toEqual([...placeFlagKinds]);
});

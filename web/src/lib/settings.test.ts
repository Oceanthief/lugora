import { describe, expect, it } from "vitest";

import { confirmsUsername, currentConsents, exportFileName, inBatches, validateName } from "./settings";

describe("validateName", () => {
  it("aceita um nome com até 80 caracteres, sem contar os espaços das pontas", () => {
    expect(validateName("Victor")).toBeNull();
    expect(validateName(`  ${"a".repeat(80)}  `)).toBeNull();
  });

  it("recusa o nome em branco ou longo demais", () => {
    expect(validateName("")).toBe("nameRequired");
    expect(validateName("   ")).toBe("nameRequired");
    expect(validateName("a".repeat(81))).toBe("nameTooLong");
  });
});

describe("confirmsUsername", () => {
  it("vale com ou sem o @, com espaços e maiúsculas", () => {
    expect(confirmsUsername("victor", "victor")).toBe(true);
    expect(confirmsUsername(" @Victor ", "victor")).toBe(true);
  });

  it("não vale com outro @ ou vazio", () => {
    expect(confirmsUsername("victor2", "victor")).toBe(false);
    expect(confirmsUsername("", "victor")).toBe(false);
  });
});

describe("currentConsents", () => {
  it("vale a resposta mais recente de cada finalidade", () => {
    expect(
      currentConsents([
        { purpose: "precise_location", granted: true, created_at: "2026-11-01T10:00:00Z" },
        { purpose: "precise_location", granted: false, created_at: "2026-12-20T10:00:00Z" },
        { purpose: "emails", granted: true, created_at: "2026-11-01T10:00:00Z" },
        { purpose: "essential", granted: true, created_at: "2026-11-01T10:00:00Z" },
      ]),
    ).toEqual({ precise_location: false, emails: true, analytics: false });
  });

  it("sem resposta, vale não", () => {
    expect(currentConsents([])).toEqual({ precise_location: false, emails: false, analytics: false });
  });
});

describe("exportFileName", () => {
  it("leva a data do dia", () => {
    expect(exportFileName("2026-12-22")).toBe("lugora-meus-dados-2026-12-22.json");
  });
});

describe("inBatches", () => {
  it("divide a lista em pedaços do tamanho pedido", () => {
    expect(inBatches([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(inBatches([], 2)).toEqual([]);
  });
});

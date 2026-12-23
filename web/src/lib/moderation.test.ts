import { describe, expect, it } from "vitest";

import {
  isReportReason,
  isReportTarget,
  reportErrorFromDatabase,
  reportKey,
} from "./moderation";

describe("moderação", () => {
  it("reconhece só os alvos e motivos fixos", () => {
    expect(isReportTarget("visit")).toBe(true);
    expect(isReportTarget("comment")).toBe(false);
    expect(isReportReason("private_info")).toBe(true);
    expect(isReportReason("ugly")).toBe(false);
    expect(isReportReason(undefined)).toBe(false);
  });

  it("traduz o erro do banco", () => {
    expect(reportErrorFromDatabase({ code: "23505" })).toBe("alreadyReported");
    expect(reportErrorFromDatabase({ message: "own_content" })).toBe(
      "ownContent",
    );
    expect(reportErrorFromDatabase({ message: "target_not_found" })).toBe(
      "notFound",
    );
    expect(reportErrorFromDatabase({ code: "XX000" })).toBe("failed");
    expect(reportErrorFromDatabase(null)).toBe("failed");
  });

  it("monta a chave do alvo", () => {
    expect(reportKey("photo", "abc")).toBe("photo:abc");
  });
});

import { describe, expect, it } from "vitest";

import {
  altTextLength,
  exifDateToISODate,
  exifPosition,
  normalizeAltText,
  photoErrorFromDatabase,
  photoHintsFromTags,
  validatePhotoFile,
} from "./photos";

const today = "2026-12-17";

describe("validatePhotoFile", () => {
  it("aceita JPEG, PNG e WebP de até 10 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) {
      expect(validatePhotoFile({ type, size: 10 * 1024 * 1024 }, 10)).toBeNull();
    }
  });

  it("recusa outros formatos, como HEIC e GIF", () => {
    expect(validatePhotoFile({ type: "image/heic", size: 1000 }, 10)).toBe("photoType");
    expect(validatePhotoFile({ type: "image/gif", size: 1000 }, 10)).toBe("photoType");
    expect(validatePhotoFile({ type: "", size: 1000 }, 10)).toBe("photoType");
  });

  it("recusa a foto acima do limite", () => {
    expect(validatePhotoFile({ type: "image/jpeg", size: 10 * 1024 * 1024 + 1 }, 10)).toBe("photoTooBig");
    expect(validatePhotoFile({ type: "image/jpeg", size: 3 * 1024 * 1024 }, 2)).toBe("photoTooBig");
  });
});

describe("exifDateToISODate", () => {
  it("fica só com a data, sem a hora", () => {
    expect(exifDateToISODate("2026:11:20 15:30:00", today)).toBe("2026-11-20");
    expect(exifDateToISODate("2026:11:20", today)).toBe("2026-11-20");
  });

  it("aceita hoje e recusa o futuro: o relógio da câmera pode estar errado", () => {
    expect(exifDateToISODate("2026:12:17 23:59:59", today)).toBe("2026-12-17");
    expect(exifDateToISODate("2026:12:18 00:00:00", today)).toBeNull();
  });

  it("recusa dia que não existe, data muito antiga e texto estranho", () => {
    expect(exifDateToISODate("2026:02:30 10:00:00", today)).toBeNull();
    expect(exifDateToISODate("1899:12:31 10:00:00", today)).toBeNull();
    expect(exifDateToISODate("0000:00:00 00:00:00", today)).toBeNull();
    expect(exifDateToISODate("20/11/2026", today)).toBeNull();
    expect(exifDateToISODate(undefined, today)).toBeNull();
    expect(exifDateToISODate(20261120, today)).toBeNull();
  });
});

describe("exifPosition", () => {
  it("usa a latitude e a longitude da foto", () => {
    expect(exifPosition({ Latitude: -21.7625, Longitude: -43.3503 })).toEqual({ latitude: -21.7625, longitude: -43.3503 });
  });

  it("ignora 0, 0, que algumas câmeras gravam sem GPS", () => {
    expect(exifPosition({ Latitude: 0, Longitude: 0 })).toBeNull();
  });

  it("ignora posição fora do mundo ou incompleta", () => {
    expect(exifPosition({ Latitude: 91, Longitude: 10 })).toBeNull();
    expect(exifPosition({ Latitude: Number.NaN, Longitude: 10 })).toBeNull();
    expect(exifPosition({ Latitude: -21.7 })).toBeNull();
    expect(exifPosition({ Latitude: "-21.7", Longitude: "-43.3" })).toBeNull();
    expect(exifPosition(undefined)).toBeNull();
  });
});

describe("photoHintsFromTags", () => {
  it("junta a data e a posição", () => {
    expect(
      photoHintsFromTags(
        { exif: { DateTimeOriginal: { description: "2026:11:20 15:30:00" } }, gps: { Latitude: -21.7, Longitude: -43.3 } },
        today,
      ),
    ).toEqual({ visitedOn: "2026-11-20", position: { latitude: -21.7, longitude: -43.3 } });
  });

  it("sem metadados, não sugere nada", () => {
    expect(photoHintsFromTags({}, today)).toEqual({ visitedOn: null, position: null });
  });
});

describe("photoErrorFromDatabase", () => {
  it("traduz o limite de fotos e a visita de outra pessoa", () => {
    expect(photoErrorFromDatabase({ code: "P0001", message: "too_many_photos" })).toBe("tooManyPhotos");
    expect(photoErrorFromDatabase({ code: "42501", message: "photo_visit_not_found" })).toBe("visitNotFound");
    expect(photoErrorFromDatabase({ code: "42501", message: "new row violates row-level security policy" })).toBe(
      "visitNotFound",
    );
  });

  it("o resto é falha", () => {
    expect(photoErrorFromDatabase({ code: "08006", message: "connection failure" })).toBe("failed");
    expect(photoErrorFromDatabase(null)).toBe("failed");
  });
});

describe("texto alternativo", () => {
  it("tira os espaços das pontas, e vazio vira nada", () => {
    expect(normalizeAltText("  Fachada  ")).toBe("Fachada");
    expect(normalizeAltText("   ")).toBeNull();
    expect(normalizeAltText(undefined)).toBeNull();
    expect(normalizeAltText(42)).toBeNull();
  });

  it("conta como o banco: um emoji é uma letra", () => {
    expect(altTextLength("café ☕")).toBe(6);
    expect(altTextLength("👍🏽")).toBe(2);
  });
});

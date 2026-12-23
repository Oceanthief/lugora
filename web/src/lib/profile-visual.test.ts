import { describe, expect, it } from "vitest";

import type { StoredPhoto } from "./photos";
import {
  BIO_MAX_LENGTH,
  coverPhoto,
  dayOf,
  favoriteSlots,
  groupByMonth,
  monthLabel,
  normalizeBio,
  toggleFavorite,
  validateBio,
  type DiaryVisit,
} from "./profile-visual";

const photo = (id: string): StoredPhoto => ({
  id,
  url: `https://fotos.example/${id}.webp`,
  thumbnailUrl: `https://fotos.example/${id}-mini.webp`,
  width: 1600,
  height: 1200,
  altText: null,
});

const visit = (overrides: Partial<DiaryVisit> & Pick<DiaryVisit, "id" | "visitedOn">): DiaryVisit => ({
  placeId: "p1",
  placeName: "Lanchonete",
  category: "casual_eatery",
  rating: 4,
  photo: null,
  isFirst: false,
  ...overrides,
});

const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

describe("bio", () => {
  it("apaga a bio vazia ou só de espaços", () => {
    expect(normalizeBio("   ")).toBeNull();
    expect(normalizeBio(" Gosto de café ")).toBe("Gosto de café");
  });

  it("aceita até o limite do banco e recusa acima", () => {
    expect(validateBio("x".repeat(BIO_MAX_LENGTH))).toBeNull();
    expect(validateBio("x".repeat(BIO_MAX_LENGTH + 1))).toBe("bioTooLong");
    expect(validateBio("")).toBeNull();
  });
});

describe("diário por mês", () => {
  it("agrupa por mês, do mais recente para o mais antigo, e dentro do mês também", () => {
    const grouped = groupByMonth([
      visit({ id: "a", visitedOn: "2026-11-03" }),
      visit({ id: "b", visitedOn: "2026-12-20" }),
      visit({ id: "c", visitedOn: "2026-12-02" }),
      visit({ id: "d", visitedOn: "2025-12-25" }),
    ]);
    expect(grouped.map((group) => group.month)).toEqual(["2026-12", "2026-11", "2025-12"]);
    expect(grouped[0].visits.map((item) => item.id)).toEqual(["b", "c"]);
  });

  it("não muda a lista recebida e devolve vazio para ninguém", () => {
    const list = [visit({ id: "a", visitedOn: "2026-11-03" }), visit({ id: "b", visitedOn: "2026-12-20" })];
    groupByMonth(list);
    expect(list[0].id).toBe("a");
    expect(groupByMonth([])).toEqual([]);
  });

  it("escreve o mês por extenso e destaca o dia", () => {
    expect(monthLabel("2026-12", months)).toBe("Dezembro de 2026");
    expect(monthLabel("2026-01", months)).toBe("Janeiro de 2026");
    expect(dayOf("2026-12-05")).toBe("05");
  });
});

describe("favoritos", () => {
  const visits = [
    visit({ id: "v1", visitedOn: "2026-10-01", placeId: "p1", rating: 3, photo: photo("f1") }),
    visit({ id: "v2", visitedOn: "2026-12-01", placeId: "p1", rating: 4.5 }),
    visit({ id: "v3", visitedOn: "2026-11-01", placeId: "p2", placeName: "Praça", category: "plaza", rating: 5 }),
  ];

  it("usa a nota da visita mais recente e a foto mais recente que existir, na ordem das posições", () => {
    const slots = favoriteSlots(
      [
        { position: 2, placeId: "p1" },
        { position: 1, placeId: "p2" },
      ],
      visits,
    );
    expect(slots.map((slot) => slot.placeId)).toEqual(["p2", "p1"]);
    expect(slots[1]).toMatchObject({ rating: 4.5, placeName: "Lanchonete", photo: photo("f1") });
    expect(slots[0]).toMatchObject({ rating: 5, placeName: "Praça", photo: null });
  });

  it("tira o favorito cujas visitas quem vê não pode ver", () => {
    const slots = favoriteSlots([{ position: 1, placeId: "p9" }], visits);
    expect(slots).toEqual([]);
  });

  it("a capa é a foto do primeiro favorito, se ele tiver; sem foto, nenhuma", () => {
    expect(coverPhoto(favoriteSlots([{ position: 1, placeId: "p1" }], visits))).toEqual(photo("f1"));
    expect(coverPhoto(favoriteSlots([{ position: 1, placeId: "p2" }, { position: 2, placeId: "p1" }], visits))).toBeNull();
    expect(coverPhoto([])).toBeNull();
  });

  it("escolher favoritos mantém a ordem e respeita o limite", () => {
    expect(toggleFavorite([], "a", 2)).toEqual(["a"]);
    expect(toggleFavorite(["a"], "b", 2)).toEqual(["a", "b"]);
    expect(toggleFavorite(["a", "b"], "c", 2)).toEqual(["a", "b"]);
    expect(toggleFavorite(["a", "b"], "a", 2)).toEqual(["b"]);
  });
});

/**
 * O visual do perfil (Fatia 8, Entrega 3; identidade.md, "Perfil"): a bio, os favoritos, a capa e o
 * Diário por mês. Sem rede nem banco: o mesmo código monta o próprio perfil e o de outra pessoa; o que
 * muda é quais visitas chegam aqui, já filtradas pelo RLS (ADR 0019).
 */

import type { StoredPhoto } from "./photos";

/** O mesmo limite do banco (profiles.bio). */
export const BIO_MAX_LENGTH = 160;

/** Favoritos no topo do perfil. O valor que vale vem do banco (`profile_max_favorites`). */
export const DEFAULT_MAX_FAVORITES = 4;

export type BioError = "bioTooLong";

/** Uma bio vazia ou só de espaços é apagada (null). */
export function normalizeBio(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function validateBio(value: string): BioError | null {
  const bio = normalizeBio(value);
  if (bio && bio.length > BIO_MAX_LENGTH) return "bioTooLong";
  return null;
}

/** Uma visita no Diário, já com a foto de capa dela (a primeira) e o selo. */
export type DiaryVisit = {
  id: string;
  placeId: string;
  placeName: string;
  category: string | null;
  /** AAAA-MM-DD. */
  visitedOn: string;
  rating: number;
  photo: StoredPhoto | null;
  /** Primeira visita registrada no Lugora a este lugar (seção 7.2). */
  isFirst: boolean;
};

export type DiaryMonth = {
  /** AAAA-MM. */
  month: string;
  visits: DiaryVisit[];
};

/** Datas AAAA-MM-DD podem ser comparadas como texto. Empate: a visita de id maior primeiro, para a ordem ser estável. */
function newestFirst(a: { visitedOn: string; id: string }, b: { visitedOn: string; id: string }): number {
  return b.visitedOn.localeCompare(a.visitedOn) || b.id.localeCompare(a.id);
}

/** O Diário: as visitas por mês, do mais recente para o mais antigo, e dentro do mês também. */
export function groupByMonth(visits: readonly DiaryVisit[]): DiaryMonth[] {
  const months = new Map<string, DiaryVisit[]>();
  for (const visit of [...visits].sort(newestFirst)) {
    const month = visit.visitedOn.slice(0, 7);
    const list = months.get(month);
    if (list) list.push(visit);
    else months.set(month, [visit]);
  }
  return [...months.entries()].map(([month, list]) => ({ month, visits: list }));
}

/** "Dezembro de 2026", a partir de AAAA-MM e dos nomes dos meses. */
export function monthLabel(month: string, monthNames: readonly string[]): string {
  const [year, index] = month.split("-");
  const name = monthNames[Number(index) - 1] ?? month;
  return `${name} de ${year}`;
}

/** O dia do mês, com dois dígitos, para o destaque da lista. */
export function dayOf(isoDate: string): string {
  return isoDate.slice(8, 10);
}

export type FavoriteSlot = {
  position: number;
  placeId: string;
  placeName: string;
  category: string | null;
  /** A nota da visita mais recente ao lugar, entre as visitas que chegaram. */
  rating: number;
  photo: StoredPhoto | null;
};

/**
 * Os favoritos com a nota e a foto, tiradas das visitas que chegaram. Um favorito sem nenhuma visita
 * entre elas sai da lista: é o caso de quem vê o perfil de outra pessoa sem poder ver a visita (o
 * RLS já esconde a linha, mas o app confere de novo).
 */
export function favoriteSlots(
  favorites: readonly { position: number; placeId: string }[],
  visits: readonly DiaryVisit[],
): FavoriteSlot[] {
  const byPlace = new Map<string, DiaryVisit[]>();
  for (const visit of [...visits].sort(newestFirst)) {
    const list = byPlace.get(visit.placeId);
    if (list) list.push(visit);
    else byPlace.set(visit.placeId, [visit]);
  }
  return [...favorites]
    .sort((a, b) => a.position - b.position)
    .flatMap((favorite) => {
      const placeVisits = byPlace.get(favorite.placeId);
      if (!placeVisits || placeVisits.length === 0) return [];
      const latest = placeVisits[0];
      const withPhoto = placeVisits.find((visit) => visit.photo !== null);
      return [
        {
          position: favorite.position,
          placeId: favorite.placeId,
          placeName: latest.placeName,
          category: latest.category,
          rating: latest.rating,
          photo: withPhoto?.photo ?? null,
        },
      ];
    });
}

/** A capa é a foto do primeiro favorito (decisão do Victor, 22/12/2026). Sem foto, uma faixa de cor. */
export function coverPhoto(slots: readonly FavoriteSlot[]): StoredPhoto | null {
  return slots[0]?.photo ?? null;
}

/**
 * Escolher favoritos: adiciona ou tira um lugar, mantendo a ordem de escolha e o limite. Devolve a
 * mesma lista quando não cabe mais um.
 */
export function toggleFavorite(selected: readonly string[], placeId: string, max: number): string[] {
  if (selected.includes(placeId)) return selected.filter((id) => id !== placeId);
  if (selected.length >= max) return [...selected];
  return [...selected, placeId];
}

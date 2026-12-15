/**
 * Dados dos protótipos da Fatia 4.1: a demonstração de mock-data.ts (pessoas
 * fictícias e lugares reais de JF) no formato de cada tela. Nada vem do banco.
 *
 * As fotos vêm de fotos.json, que o script `npm run fotos:prototipos` escreve
 * depois de reduzir as fotos e tirar os metadados. Lugar sem foto mostra o
 * ícone da categoria.
 */

import "server-only";

import type { PlaceCategory } from "@/lib/categories";
import {
  getCity,
  getFeed,
  getWantToGo,
  mockAllVisits,
  mockPlaces,
  mockProfile,
  mockVisits,
  type MockPlace,
  type MockUser,
  type MockVisit,
} from "@/lib/mock-data";
import type { Occasion } from "@/lib/occasions";

import photoManifest from "./fotos.json";

export type Photo = {
  /** Foto grande, com até 1.200 px de largura. */
  src: string;
  /** Miniatura quadrada, para pinos e listas. */
  thumb: string;
  width: number;
  height: number;
};

/** Chave "capa" para a capa do perfil; as outras são ids de lugares. */
const photos = photoManifest as Record<string, Photo>;

export function photoFor(placeId: string): Photo | undefined {
  return photos[placeId];
}

export const coverPhoto: Photo | undefined = photos.capa;

/** Um lugar no mapa e nas listas: a última visita manda na nota e na data. */
export type ProtoPlace = {
  id: string;
  name: string;
  category: PlaceCategory;
  location: [lng: number, lat: number];
  rating: number;
  lastVisitedOn: string;
  visitCount: number;
  photo?: Photo;
};

function placeById(id: string): MockPlace | undefined {
  return mockPlaces.find((place) => place.id === id);
}

function newestFirst(a: MockVisit, b: MockVisit): number {
  return b.visitedOn.localeCompare(a.visitedOn) || a.id.localeCompare(b.id);
}

/** Os lugares do Victor, do mais bem avaliado ao menos (empate: o mais recente). */
export function myPlaces(): ProtoPlace[] {
  const byPlace = new Map<string, MockVisit[]>();
  for (const visit of mockVisits) {
    byPlace.set(visit.placeId, [...(byPlace.get(visit.placeId) ?? []), visit]);
  }
  return [...byPlace.entries()]
    .flatMap(([placeId, visits]) => {
      const place = placeById(placeId);
      if (!place) return [];
      const [last] = [...visits].sort(newestFirst);
      return [
        {
          id: place.id,
          name: place.name,
          category: place.category,
          location: place.location,
          rating: last.rating,
          lastVisitedOn: last.visitedOn,
          visitCount: visits.length,
          photo: photoFor(place.id),
        },
      ];
    })
    .sort((a, b) => b.rating - a.rating || b.lastVisitedOn.localeCompare(a.lastVisitedOn));
}

/** Os quatro favoritos do perfil: por enquanto, as quatro melhores notas. */
export function favorites(): ProtoPlace[] {
  return myPlaces().slice(0, 4);
}

export type DiaryEntry = {
  visit: MockVisit;
  place: MockPlace;
  photo?: Photo;
};

/** O diário: as visitas do Victor, da mais recente para a mais antiga. */
export function diary(): DiaryEntry[] {
  return [...mockVisits].sort(newestFirst).flatMap((visit) => {
    const place = placeById(visit.placeId);
    return place ? [{ visit, place, photo: photoFor(place.id) }] : [];
  });
}

/** Comentários fictícios, para o feed mostrar visitas "completas" (seção 7.1). */
const COMMENTS = [
  "Primeira vez aqui, e já quero voltar.",
  "Lugar tranquilo para conversar sem pressa.",
  "Fim de tarde perfeito com a turma.",
  "Voltei depois de meses e continua do mesmo jeito bom.",
];

export type FeedEntry = {
  visit: MockVisit;
  user: MockUser;
  place: MockPlace;
  cityName: string;
  occasions: readonly Occasion[];
  comment?: string;
  /** Duas de cada três visitas têm foto, para o feed mostrar os dois jeitos. */
  hasPhoto: boolean;
  photo?: Photo;
};

/** As visitas de quem o Victor segue, da mais recente para a mais antiga. */
export function feed(limit = 12): FeedEntry[] {
  return getFeed()
    .slice(0, limit)
    .map(({ visit, user, place, city }, index) => ({
      visit,
      user,
      place,
      cityName: city.name,
      occasions: visit.occasions,
      comment: index % 2 === 0 ? COMMENTS[(index / 2) % COMMENTS.length] : undefined,
      hasPhoto: index % 3 !== 2,
      photo: photoFor(place.id),
    }));
}

export type TrendingEntry = {
  place: MockPlace;
  people: number;
  photo?: Photo;
};

/** Janela do "em alta", contada a partir da visita mais recente da demonstração. */
const TRENDING_DAYS = 28;

/**
 * "Em alta": os lugares com mais pessoas diferentes nas últimas 4 semanas. No
 * app de verdade, só visitas públicas e já publicadas contam (regra dos
 * números públicos, CLAUDE.md).
 */
export function trending(limit = 8): TrendingEntry[] {
  const latest = mockAllVisits.reduce((max, visit) => (visit.visitedOn > max ? visit.visitedOn : max), "");
  const since = new Date(`${latest}T12:00:00Z`);
  since.setUTCDate(since.getUTCDate() - TRENDING_DAYS);
  const sinceIso = since.toISOString().slice(0, 10);

  const people = new Map<string, Set<string>>();
  for (const visit of mockAllVisits) {
    if (visit.visitedOn < sinceIso) continue;
    people.set(visit.placeId, (people.get(visit.placeId) ?? new Set()).add(visit.userId));
  }
  return [...people.entries()]
    .flatMap(([placeId, users]) => {
      const place = placeById(placeId);
      return place ? [{ place, people: users.size, photo: photoFor(placeId) }] : [];
    })
    .sort((a, b) => b.people - a.people || a.place.name.localeCompare(b.place.name, "pt-BR"))
    .slice(0, limit);
}

export function wantToGo() {
  return getWantToGo().map((entry) => ({ ...entry, photo: photoFor(entry.place.id) }));
}

/** "Bia Andrade" vira "BA": o avatar fictício, sem foto de rosto. */
export function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
}

export const profile = {
  name: mockProfile.name,
  username: mockProfile.username,
  initials: initials(mockProfile.name),
};

export function stats() {
  const placeIds = new Set(mockVisits.map((visit) => visit.placeId));
  const cityIds = new Set([...placeIds].map((id) => placeById(id)?.cityId));
  const away = mockVisits.filter((visit) => placeById(visit.placeId)?.cityId !== mockProfile.homeCityId).length;
  return {
    places: placeIds.size,
    cities: cityIds.size,
    visits: mockVisits.length,
    /** % das visitas fora da cidade onde a pessoa mora (seção 7.12). Só a própria pessoa vê. */
    travelPercent: mockVisits.length === 0 ? 0 : Math.round((away / mockVisits.length) * 100),
    homeCity: getCity(mockProfile.homeCityId)?.name ?? "",
  };
}

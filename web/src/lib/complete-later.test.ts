import { describe, expect, it } from "vitest";

import { countPlacesToComplete, latestPlacePhoto, placesToComplete, type VisitRef } from "./complete-later";
import type { MyVisitedPlace } from "./visited-places";

type City = MyVisitedPlace["city"];

const jf: City = { id: "city-jf", name: "Juiz de Fora", state: "MG", countryCode: "BR", location: [-43.35, -21.76] };
const lisboa: City = { id: "city-lis", name: "Lisboa", state: null, countryCode: "PT", location: [-9.14, 38.72] };

function place(id: string, name: string, city = jf): MyVisitedPlace {
  return {
    id,
    name,
    category: "restaurant",
    location: city.location,
    city,
    isResident: city === jf,
    rating: 4,
    lastVisitedOn: "2026-12-01",
    visitCount: 1,
    awayVisitCount: city === jf ? 0 : 1,
    isClosed: false,
  };
}

function visit(id: string, placeId: string, visitedOn: string, visibility: VisitRef["visibility"] = "public"): VisitRef {
  return { id, placeId, visitedOn, visibility };
}

describe("placesToComplete", () => {
  it("lista só os lugares sem nenhuma foto, com a visita mais recente", () => {
    const places = [place("p1", "Padaria"), place("p2", "Lanchonete")];
    const visits = [
      visit("v1", "p1", "2026-11-01"),
      visit("v2", "p1", "2026-12-05", "private"),
      visit("v3", "p2", "2026-12-02"),
    ];
    const groups = placesToComplete(places, visits, new Set(["v3"]));

    expect(groups).toHaveLength(1);
    expect(groups[0].city.name).toBe("Juiz de Fora");
    expect(groups[0].places).toEqual([
      { id: "p1", name: "Padaria", category: "restaurant", lastVisitedOn: "2026-12-05", visit: { id: "v2", visibility: "private" } },
    ]);
  });

  it("um lugar com foto numa visita antiga já está completo", () => {
    const visits = [visit("v1", "p1", "2026-10-01"), visit("v2", "p1", "2026-12-01")];
    expect(placesToComplete([place("p1", "Padaria")], visits, new Set(["v1"]))).toEqual([]);
  });

  it("põe primeiro as cidades com mais lugares e, em cada uma, a visita mais recente", () => {
    const places = [
      place("p1", "Padaria"),
      place("p2", "Pastelaria", lisboa),
      place("p3", "Museu", lisboa),
      place("p4", "Café", lisboa),
    ];
    const visits = [
      visit("v1", "p1", "2026-12-10"),
      visit("v2", "p2", "2026-09-01"),
      visit("v3", "p3", "2026-09-03"),
      visit("v4", "p4", "2026-09-01"),
    ];
    const groups = placesToComplete(places, visits, new Set());

    expect(groups.map((group) => group.city.name)).toEqual(["Lisboa", "Juiz de Fora"]);
    // No mesmo dia, a ordem é pelo nome.
    expect(groups[0].places.map((item) => item.name)).toEqual(["Museu", "Café", "Pastelaria"]);
    expect(countPlacesToComplete(groups)).toBe(4);
  });

  it("no mesmo dia, escolhe sempre a mesma visita", () => {
    const visits = [visit("a", "p1", "2026-12-01"), visit("b", "p1", "2026-12-01")];
    const first = placesToComplete([place("p1", "Padaria")], visits, new Set());
    const reversed = placesToComplete([place("p1", "Padaria")], [...visits].reverse(), new Set());
    expect(first[0].places[0].visit.id).toBe("b");
    expect(reversed[0].places[0].visit.id).toBe("b");
  });

  it("sem lugares, a lista fica vazia", () => {
    expect(placesToComplete([], [], new Set())).toEqual([]);
    expect(countPlacesToComplete([])).toBe(0);
  });
});

describe("latestPlacePhoto", () => {
  it("escolhe a primeira foto da visita mais recente que tem foto", () => {
    const photo = latestPlacePhoto([
      { id: "v1", visitedOn: "2026-10-01", photos: [{ id: "antiga", position: 1 }] },
      { id: "v2", visitedOn: "2026-12-01", photos: [] },
      { id: "v3", visitedOn: "2026-11-01", photos: [{ id: "segunda", position: 2 }, { id: "primeira", position: 1 }] },
    ]);
    expect(photo?.id).toBe("primeira");
  });

  it("sem foto, não há o que mostrar", () => {
    expect(latestPlacePhoto([{ id: "v1", visitedOn: "2026-12-01", photos: [] }])).toBeNull();
    expect(latestPlacePhoto([])).toBeNull();
  });
});

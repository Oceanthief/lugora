"use client";

// Client Component: o mapa do perfil de outra pessoa. A cidade tocada muda a tela na hora.

import { useState } from "react";

import { Legend } from "@/components/map-view";
import { cityName, selectionKey, VisitMap, type MapSelection } from "@/components/visit-map";
import { strings } from "@/content/pt-BR";
import type { CitySummary, CountrySummary } from "@/lib/map-levels";

const text = strings.publicProfile;
const mapText = strings.map;

/**
 * O mapa grosso do perfil público (seção 9.3, teste de aceitação 7): só cidades e países, sem os
 * lugares, sem as cidades marcadas e sem a aba "Minha cidade". A lista embaixo é a alternativa ao mapa.
 */
export function PublicMap({
  cities,
  countries,
  levels,
  countryLevels,
}: {
  cities: readonly CitySummary[];
  countries: readonly CountrySummary[];
  levels: readonly number[];
  countryLevels: readonly number[];
}) {
  const [selection, setSelection] = useState<MapSelection | null>(null);
  const selected = selection?.kind === "city" ? selection.city : null;

  return (
    <>
      <div className="relative mt-3 h-72 overflow-hidden rounded-card border border-line">
        <VisitMap
          inline
          places={[]}
          cities={cities}
          markedCities={[]}
          countries={countries}
          tab="trips"
          selectedKey={selection ? selectionKey(selection) : null}
          onSelect={setSelection}
          onBackgroundClick={() => setSelection(null)}
        />
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-ink-muted">
        {selected ? text.selectedCity(cityName(selected), mapText.places(selected.places)) : ""}
      </p>
      <div className="mt-2">
        <Legend levels={levels} countryLevels={countryLevels} />
      </div>
    </>
  );
}

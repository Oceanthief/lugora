/**
 * Os países pintados na aba Viagens (seção 7.4: países como polígonos). Os contornos vêm de um
 * arquivo estático (ADR 0016) e ficam por baixo dos nomes do mapa base. A cor de cada país é a da
 * faixa de lugares distintos, com os mesmos tokens dos círculos das cidades.
 */

import type { ExpressionSpecification, FilterSpecification, Map as MapLibreMap } from "maplibre-gl";

import { COUNTRIES_URL } from "./countries";
import type { ColorToken } from "./design-tokens";
import type { CountrySummary } from "./map-levels";

const SOURCE = "lugora-countries";
const FILL_LAYER = "lugora-countries-fill";
const LINE_LAYER = "lugora-countries-line";

/** De longe, a cor quase cheia; ao aproximar, ela some antes de os lugares aparecerem (zoom 9). */
const FADE: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 4, 0.85, 8, 0];
const MAX_ZOOM = 8;

type Palette = Readonly<Record<ColorToken, string>>;

/** Quais países aparecem e a cor de cada um: "Já estive" (nível 0) ou a faixa de 1 a 4. */
export function countryLayerStyle(
  countries: readonly Pick<CountrySummary, "code" | "level">[],
  palette: Palette,
): { filter: FilterSpecification; fillColor: ExpressionSpecification | string } {
  const branches = [0, 1, 2, 3, 4].flatMap((level) => {
    const codes = countries.filter((country) => country.level === level).map((country) => country.code);
    const color = level === 0 ? palette.marked : palette[`level-${level}` as ColorToken];
    return codes.length > 0 ? [codes, color] : [];
  });
  return {
    filter: ["in", ["get", "code"], ["literal", countries.map((country) => country.code)]],
    // O tipo do MapLibre só descreve listas de tamanho fixo; esta tem um par de ramos por faixa usada.
    fillColor:
      branches.length > 0
        ? (["match", ["get", "code"], ...branches, palette.marked] as unknown as ExpressionSpecification)
        : palette.marked,
  };
}

/**
 * Pinta os países no mapa. Chame de novo a cada troca de estilo (tema), porque o estilo novo chega
 * sem as camadas do app. Enquanto não há país para pintar (Minha cidade), o arquivo nem é baixado.
 */
export function drawCountries(
  map: MapLibreMap,
  countries: readonly Pick<CountrySummary, "code" | "level">[],
  palette: Palette,
  attribution: string,
): void {
  if (!map.getSource(SOURCE)) {
    if (countries.length === 0) return;
    map.addSource(SOURCE, { type: "geojson", data: COUNTRIES_URL, attribution });
    // Por baixo do primeiro texto do mapa base: os nomes dos países e das cidades continuam legíveis.
    const firstLabel = map.getStyle().layers.find((layer) => layer.type === "symbol")?.id;
    map.addLayer(
      { id: FILL_LAYER, type: "fill", source: SOURCE, maxzoom: MAX_ZOOM, paint: { "fill-opacity": FADE } },
      firstLabel,
    );
    // O contorno na cor do texto separa do mapa até o país mais apagado (3:1, testado).
    map.addLayer(
      { id: LINE_LAYER, type: "line", source: SOURCE, maxzoom: MAX_ZOOM, paint: { "line-width": 1, "line-opacity": FADE } },
      firstLabel,
    );
  }

  const { filter, fillColor } = countryLayerStyle(countries, palette);
  map.setFilter(FILL_LAYER, filter);
  map.setFilter(LINE_LAYER, filter);
  map.setPaintProperty(FILL_LAYER, "fill-color", fillColor);
  map.setPaintProperty(LINE_LAYER, "line-color", palette.ink);
}

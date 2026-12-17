import type { Map as MapLibreMap } from "maplibre-gl";

import type { Theme } from "./design-tokens";

/**
 * Configuração do mapa base.
 *
 * Os endereços dos estilos ficam só aqui: trocar de provedor de mapas é mudar
 * estas linhas (ADR 0001). O mapa acompanha o tema do app, escolhido na Fatia
 * 4.1: positron, calmo, no claro; fiord no escuro (docs/design/identidade.md).
 */
export const MAP_STYLES: Record<Theme, string> = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/fiord",
};

/** As camadas de nomes de bairros e cidades do fiord. O positron usa outros nomes, então nada muda nele. */
const FIORD_PLACE_LAYERS = ["place_suburb", "place_village", "place_other", "place_town", "place_city", "place_city_large"];

/**
 * No fiord, o nome do bairro é azul sobre azul (2,4:1). Com a cor do texto do
 * tema (`color`), passa a 6,9:1. Chame a cada estilo carregado.
 */
export function makeLabelsReadable(map: MapLibreMap, color: string) {
  for (const id of FIORD_PLACE_LAYERS) {
    if (map.getLayer(id)) map.setPaintProperty(id, "text-color", color);
  }
}

/** Copiado para public/ por scripts/copy-maplibre-worker.mjs. */
export const MAP_WORKER_URL = "/maplibre-gl-worker.mjs";

export type MapCamera = {
  /** O MapLibre usa [longitude, latitude], nessa ordem (como o GeoJSON). */
  center: [lng: number, lat: number];
  zoom: number;
};

export const JUIZ_DE_FORA: MapCamera = {
  center: [-43.35, -21.76],
  zoom: 13,
};

/**
 * Menor retângulo que contém todos os pontos, como [[oeste, sul], [leste, norte]]
 * (o formato que o MapLibre usa para enquadrar). Sem pontos, devolve null.
 */
export function boundsOf(
  locations: readonly (readonly [lng: number, lat: number])[],
): [[number, number], [number, number]] | null {
  if (locations.length === 0) return null;
  const lngs = locations.map(([lng]) => lng);
  const lats = locations.map(([, lat]) => lat);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

/**
 * Os pontos que cabem juntos numa tela de `maxSpan` graus de longitude, escolhendo o trecho do mundo
 * com mais pontos. No celular, o mapa não afasta o bastante para mostrar, por exemplo, Nova York e
 * Tóquio ao mesmo tempo: enquadrar as duas deixaria as duas fora da tela.
 */
export function busiestStretch<T extends readonly [lng: number, lat: number]>(locations: readonly T[], maxSpan: number): T[] {
  const sorted = [...locations].sort((a, b) => a[0] - b[0]);
  let best: T[] = [];
  let end = 0;
  sorted.forEach((first, start) => {
    while (end < sorted.length && sorted[end][0] - first[0] <= maxSpan) end += 1;
    if (end - start > best.length) best = sorted.slice(start, end);
  });
  return best;
}

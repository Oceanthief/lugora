"use client";

// Client Component: o MapLibre desenha o mapa no navegador (WebGL), então
// ele só pode rodar depois que a página chega ao aparelho.

import "maplibre-gl/dist/maplibre-gl.css";

import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useEffectEvent, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";

import { strings } from "@/content/pt-BR";
import { categoryLabel } from "@/lib/category-label";
import { iconPathsFor } from "@/lib/category-icons";
import { drawCountries } from "@/lib/country-layer";
import { colors, levelTextTokens } from "@/lib/design-tokens";
import { formatRating } from "@/lib/format";
import {
  boundsOf,
  busiestStretch,
  JUIZ_DE_FORA,
  makeLabelsReadable,
  MAP_STYLES,
  MAP_WORKER_URL,
  type MapCamera,
} from "@/lib/map-config";
import type { CitySummary, CountrySummary, MapTab } from "@/lib/map-levels";
import { cityPlace, type MarkedCity } from "@/lib/marked-cities";
import { useColorScheme } from "@/lib/use-color-scheme";
import type { LngLat, MyVisitedPlace } from "@/lib/visited-places";

const text = strings.map;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** De longe, o mapa mostra as cidades pela faixa; a partir deste zoom, os lugares. */
export const PLACES_ZOOM = 9;
/** O mais perto que o mapa chega sozinho: de um lugar, as ruas; de uma cidade marcada, a região. */
const PLACE_MAX_ZOOM = 15;
const CITY_MAX_ZOOM = 7;
/** Margem dos lados ao enquadrar, em px. No computador, a lista ocupa a esquerda. */
const SIDE_PADDING = 48;
const DESKTOP_WIDTH = 1024;
const DESKTOP_LIST_PADDING = 360;
/** No zoom 0, o mundo inteiro (360 graus) ocupa 512 px. O mapa não afasta além da altura da tela. */
const WORLD_SIZE = 512;
/** Caixa de cada pílula na tela, em px: duas pílulas nunca se cobrem. */
const PILL_BOX = { width: 84, height: 44 };
/** No celular, o cartão do lugar cobre a parte de baixo: o lugar sobe para aparecer acima dele. */
const MOBILE_SHEET_OFFSET = -150;

const LEVEL_FILL = ["bg-level-1", "bg-level-2", "bg-level-3", "bg-level-4"] as const;
const LEVEL_TEXT = { ink: "text-ink", canvas: "text-canvas" } as const;

/** O que a pessoa tocou no mapa ou na lista: abre o cartão. */
export type MapSelection =
  | { kind: "place"; place: MyVisitedPlace }
  | { kind: "city"; city: CitySummary }
  | { kind: "marked"; city: MarkedCity };

export function selectionKey(selection: MapSelection): string {
  return selection.kind === "place" ? `place:${selection.place.id}` : `${selection.kind}:${selection.city.id}`;
}

function selectionLocation(selection: MapSelection): LngLat {
  return selection.kind === "place" ? selection.place.location : selection.city.location;
}

export type VisitMapHandle = {
  /** Leva o mapa até o que foi escolhido na lista, perto o bastante para ver o pino. */
  show: (selection: MapSelection) => void;
};

type MapLibre = typeof import("maplibre-gl");

type PinSpot = { element: HTMLElement; location: LngLat; anchor: "bottom" | "center" };

export function VisitMap({
  ref,
  inline = false,
  places,
  cities,
  markedCities,
  countries,
  tab,
  selectedKey,
  onSelect,
  onBackgroundClick,
}: {
  ref?: Ref<VisitMapHandle>;
  /** Dentro de uma página que rola, num bloco de altura fixa (perfil público): sem as margens da tela inteira. */
  inline?: boolean;
  places: readonly MyVisitedPlace[];
  cities: readonly CitySummary[];
  markedCities: readonly MarkedCity[];
  /** Os países pintados (só em Viagens; vazio em Minha cidade). */
  countries: readonly CountrySummary[];
  tab: MapTab;
  selectedKey: string | null;
  onSelect: (selection: MapSelection) => void;
  onBackgroundClick: () => void;
}) {
  const scheme = useColorScheme();
  const containerRef = useRef<HTMLDivElement>(null);
  // Ao trocar de tela, o Next esconde esta e o efeito abaixo desmonta o mapa.
  // A câmera fica guardada aqui para o mapa voltar onde estava.
  const cameraRef = useRef<MapCamera | null>(null);
  // A aba que o mapa já enquadrou: trocar de aba enquadra de novo; voltar de outra tela, não.
  const framedTabRef = useRef<MapTab | null>(null);
  // O tema do estilo que está no mapa, para trocar só quando o tema mudar.
  const styleSchemeRef = useRef(scheme);
  // Se o estilo terminou de carregar: antes disso, o MapLibre não aceita camadas novas. A cada
  // estilo carregado (o primeiro e o de cada troca de tema), a versão sobe e os países voltam.
  const styleReadyRef = useRef(false);
  const [styleVersion, setStyleVersion] = useState(0);
  const [loaded, setLoaded] = useState<{ map: MapLibreMap; lib: MapLibre } | null>(null);
  // Um elemento por pino: o MapLibre o posiciona, e o React desenha o pino dentro dele. Só existe no
  // navegador, depois que o mapa carrega.
  const spots = useMemo(() => {
    if (!loaded) return null;
    const spot = (location: LngLat, anchor: PinSpot["anchor"]): PinSpot => ({
      element: document.createElement("div"),
      location,
      anchor,
    });
    return new Map<string, PinSpot>([
      ...places.map((place) => [`place:${place.id}`, spot(place.location, "bottom")] as const),
      ...cities.map((city) => [`city:${city.id}`, spot(city.location, "center")] as const),
      ...markedCities.map((city) => [`marked:${city.id}`, spot(city.location, "center")] as const),
    ]);
  }, [loaded, places, cities, markedCities]);
  const [view, setView] = useState<{ showPlaces: boolean; big: ReadonlySet<string> }>({
    showPlaces: false,
    big: new Set(),
  });

  const clickedBackground = useEffectEvent(() => onBackgroundClick());

  // 1. Cria o mapa, uma vez por montagem.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: MapLibreMap | undefined;
    let cancelled = false;

    // A biblioteca (cerca de 1 MB) só é baixada quando o mapa aparece.
    import("maplibre-gl").then((lib) => {
      if (cancelled) return;

      lib.setWorkerUrl(MAP_WORKER_URL);
      const camera = cameraRef.current ?? JUIZ_DE_FORA;
      const instance = new lib.Map({
        container,
        style: MAP_STYLES[styleSchemeRef.current],
        center: camera.center,
        zoom: camera.zoom,
        // Atribuição sempre aberta: em telas estreitas, o padrão a recolhe
        // num botão "i", e ela precisa continuar visível (seção 10).
        attributionControl: { compact: false },
        locale: text.controls,
      });
      map = instance;
      instance.addControl(new lib.NavigationControl({ showCompass: false }), "top-left");
      // A cada estilo (o do tema claro ou o do escuro), os nomes dos bairros ganham a cor do texto do tema.
      instance.on("style.load", () => {
        makeLabelsReadable(instance, getComputedStyle(container).color);
        styleReadyRef.current = true;
        setStyleVersion((version) => version + 1);
      });
      // Tocar no mapa, fora de um pino, fecha o cartão. O toque num pino também chega aqui, porque os
      // pinos ficam dentro do mapa: esse é ignorado, senão o cartão fecharia assim que abre.
      instance.on("click", (event) => {
        const target = event.originalEvent.target;
        if (target instanceof Element && target.closest(".maplibregl-marker")) return;
        clickedBackground();
      });
      setLoaded({ map: instance, lib });
    });

    return () => {
      cancelled = true;
      styleReadyRef.current = false;
      setLoaded(null);
      if (map) {
        const { lng, lat } = map.getCenter();
        cameraRef.current = { center: [lng, lat], zoom: map.getZoom() };
        map.remove();
      }
    };
  }, []);

  // 2. O mapa base acompanha o tema do aparelho. Os pinos são HTML e trocam sozinhos.
  useEffect(() => {
    if (!loaded || styleSchemeRef.current === scheme) return;
    styleSchemeRef.current = scheme;
    styleReadyRef.current = false;
    loaded.map.setStyle(MAP_STYLES[scheme], { diff: false });
  }, [loaded, scheme]);

  // 3. Os países da aba Viagens, com as cores do tema. Espera o estilo, que chega sem eles.
  useEffect(() => {
    if (!loaded || !styleReadyRef.current) return;
    drawCountries(loaded.map, countries, colors[scheme], text.countriesCredit);
  }, [loaded, styleVersion, countries, scheme]);

  // 4. Um marcador por lugar, cidade e cidade marcada da aba.
  useEffect(() => {
    if (!loaded || !spots) return;
    const { map, lib } = loaded;

    const markers: Marker[] = [...spots.values()].map(({ element, location, anchor }) =>
      new lib.Marker({ element, anchor }).setLngLat(location).addTo(map),
    );

    // De perto, os lugares; de longe, as cidades. A cidade marcada não tem lugares para mostrar de
    // perto, então fica em qualquer zoom. A pílula vai para quem tem a nota maior e não cobre outra.
    const byRating = [...places].sort((a, b) => b.rating - a.rating || b.lastVisitedOn.localeCompare(a.lastVisitedOn));
    const update = () => setView({ showPlaces: map.getZoom() >= PLACES_ZOOM, big: pillPlaces(map, byRating) });

    if (framedTabRef.current !== tab) {
      const { clientWidth, clientHeight } = map.getContainer();
      const left = clientWidth >= DESKTOP_WIDTH ? DESKTOP_LIST_PADDING : SIDE_PADDING;
      const widestView = (360 * (clientWidth - left - SIDE_PADDING)) / Math.max(WORLD_SIZE, clientHeight);
      // No mapa público não há lugares nem cidades marcadas: as cidades é que enquadram.
      const points = [...places, ...markedCities, ...(places.length === 0 ? cities : [])].map((item) => item.location);
      const bounds = boundsOf(busiestStretch(points, widestView));
      // Aba ainda vazia: o primeiro lugar ou a primeira cidade que chegar é que enquadra.
      if (bounds) {
        framedTabRef.current = tab;
        map.fitBounds(bounds, {
          // Em cima, a margem cobre as abas; embaixo, os cartões (viagem e legenda) e a barra que flutua.
          // No bloco do perfil público, só uma margem pequena em volta.
          padding: inline
            ? SIDE_PADDING
            : { top: 96, right: SIDE_PADDING, bottom: Math.round(Math.min(340, clientHeight * 0.45)), left },
          maxZoom: places.length > 0 ? PLACE_MAX_ZOOM : CITY_MAX_ZOOM,
          duration: 0,
        });
      }
    }
    update();
    map.on("moveend", update);

    return () => {
      map.off("moveend", update);
      for (const marker of markers) marker.remove();
    };
  }, [loaded, spots, places, cities, markedCities, tab, inline]);

  // No celular, o cartão cobre a parte de baixo da tela: o pino escolhido sobe para ficar acima dele.
  function ease(map: MapLibreMap, location: LngLat, zoom: number) {
    const desktop = map.getContainer().clientWidth >= DESKTOP_WIDTH;
    map.easeTo({ center: location, zoom, offset: [0, desktop ? 0 : MOBILE_SHEET_OFFSET] });
  }

  useImperativeHandle(ref, () => ({
    show(selection) {
      if (!loaded) return;
      const zoom = selection.kind === "place" ? PLACE_MAX_ZOOM : CITY_MAX_ZOOM;
      ease(loaded.map, selectionLocation(selection), Math.max(loaded.map.getZoom(), zoom));
    },
  }));

  function choose(selection: MapSelection) {
    onSelect(selection);
    if (loaded) ease(loaded.map, selectionLocation(selection), loaded.map.getZoom());
  }

  const edge = scheme === "dark" ? "border-ink" : "border-surface";

  function portal(key: string, pin: ReactNode) {
    const element = spots?.get(key)?.element;
    return element ? createPortal(pin, element, key) : null;
  }

  return (
    <>
      {/* As pílulas ficam por cima dos pontos, e o pino escolhido por cima de todos. Os botões de zoom
          descem para baixo das abas (e, no computador, saem de baixo da lista); a atribuição sobe para cima
          da barra flutuante e segue o tema. O "!" é necessário: o CSS do MapLibre fica fora das camadas
          do Tailwind. */}
      <div
        ref={containerRef}
        className={`h-full w-full text-ink [&_.maplibregl-ctrl-attrib]:bg-surface/85! [&_.maplibregl-ctrl-attrib]:text-ink! [&_.maplibregl-ctrl-attrib_a]:text-ink! [&_.maplibregl-marker:has([aria-pressed=true])]:z-[2] [&_.maplibregl-marker:has([data-pin=big])]:z-[1] ${
          inline
            ? ""
            : "[&_.maplibregl-ctrl-bottom-right]:mb-[calc(5.5rem+env(safe-area-inset-bottom))] [&_.maplibregl-ctrl-top-left]:mt-[4.5rem] lg:[&_.maplibregl-ctrl-top-left]:ml-[22rem]"
        }`}
      />
      {view.showPlaces
        ? places.map((place) => {
            const key = `place:${place.id}`;
            const selected = key === selectedKey;
            return portal(
              key,
              <PlacePin
                place={place}
                big={view.big.has(place.id) || selected}
                edge={edge}
                selected={selected}
                onSelect={() => choose({ kind: "place", place })}
              />,
            );
          })
        : cities.map((city) => {
            const key = `city:${city.id}`;
            return portal(
              key,
              <CityPin
                city={city}
                textClass={LEVEL_TEXT[levelTextTokens[scheme][city.level - 1]]}
                selected={key === selectedKey}
                onSelect={() => choose({ kind: "city", city })}
              />,
            );
          })}
      {markedCities.map((city) => {
        const key = `marked:${city.id}`;
        return portal(
          key,
          <MarkedPin city={city} selected={key === selectedKey} onSelect={() => choose({ kind: "marked", city })} />,
        );
      })}
    </>
  );
}

/** Os lugares que ganham a pílula: da nota maior para a menor, só quem não cobre uma pílula já posta. */
function pillPlaces(map: MapLibreMap, byRating: readonly MyVisitedPlace[]): Set<string> {
  const { clientWidth, clientHeight } = map.getContainer();
  const taken: { x: number; y: number }[] = [];
  const big = new Set<string>();
  for (const place of byRating) {
    const { x, y } = map.project(place.location);
    // Fora da tela não importa, e pular deixa a conta rápida com muitos lugares.
    if (x < -PILL_BOX.width || y < -PILL_BOX.height || x > clientWidth + PILL_BOX.width || y > clientHeight + PILL_BOX.height) {
      continue;
    }
    if (taken.every((other) => Math.abs(other.x - x) >= PILL_BOX.width || Math.abs(other.y - y) >= PILL_BOX.height)) {
      taken.push({ x, y });
      big.add(place.id);
    }
  }
  return big;
}

function placeLabel(place: MyVisitedPlace): string {
  const label = text.markerLabel(place.name, categoryLabel(place.category), formatRating(place.rating));
  return place.isClosed ? `${label}, ${strings.placeFlags.closedBadge.toLowerCase()}` : label;
}

type PinProps = { selected: boolean; onSelect: () => void };

/**
 * O lugar: pílula âmbar com o ícone da categoria e a nota. Quem cairia por cima
 * de outra pílula vira um ponto pequeno, com a mesma área de toque de 44 px.
 */
function PlacePin({ place, big, edge, selected, onSelect }: PinProps & { place: MyVisitedPlace; big: boolean; edge: string }) {
  return (
    <button
      type="button"
      data-pin={big ? "big" : "dot"}
      aria-label={placeLabel(place)}
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex min-h-11 min-w-11 cursor-pointer items-end justify-center rounded-control ${focusRing}`}
    >
      {big ? (
        <span
          className={`flex items-center gap-1 rounded-control border-2 bg-accent py-0.5 pr-2.5 pl-0.5 text-sm font-semibold text-on-accent ${edge} ${selected ? "shadow-glow" : ""}`}
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-on-accent/15">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-3.5"
            >
              {iconPathsFor(place.category).map((path) => (
                <path key={path} d={path} />
              ))}
            </svg>
          </span>
          {formatRating(place.rating)}
        </span>
      ) : (
        <span className={`mb-0.5 size-3.5 rounded-full border-2 bg-accent ${edge} ${selected ? "shadow-glow" : ""}`} />
      )}
    </button>
  );
}

/** A cidade, de longe: um círculo na cor da faixa de lugares distintos (seção 7.4), com o número. */
function CityPin({ city, textClass, selected, onSelect }: PinProps & { city: CitySummary; textClass: string }) {
  return (
    <button
      type="button"
      aria-label={text.cityLabel(cityName(city), text.places(city.places), city.level)}
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex size-11 cursor-pointer items-center justify-center rounded-full ${focusRing}`}
    >
      <span
        aria-hidden="true"
        className={`flex size-8 items-center justify-center rounded-full border-[1.5px] border-ink text-[13px] font-bold ${LEVEL_FILL[city.level - 1]} ${textClass} ${selected ? "shadow-glow" : ""}`}
      >
        {city.places}
      </span>
    </button>
  );
}

/** A cidade só marcada em "Já estive": menor, mais apagada e sem número, em qualquer zoom. */
function MarkedPin({ city, selected, onSelect }: PinProps & { city: MarkedCity }) {
  return (
    <button
      type="button"
      aria-label={text.markedLabel(`${city.name}, ${cityPlace(city)}`)}
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex size-11 cursor-pointer items-center justify-center rounded-full ${focusRing}`}
    >
      <span
        aria-hidden="true"
        className={`size-4 rounded-full border-[1.5px] border-ink bg-marked ${selected ? "shadow-glow" : ""}`}
      />
    </button>
  );
}

export function cityName(city: Pick<CitySummary, "name" | "state">): string {
  return city.state ? `${city.name}, ${city.state}` : city.name;
}

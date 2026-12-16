"use client";

// Client Component: o MapLibre desenha o mapa no navegador (WebGL).

import "maplibre-gl/dist/maplibre-gl.css";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { RatingPill } from "@/components/rating-pill";
import { strings } from "@/content/pt-BR";
import { categoryLabel } from "@/lib/category-label";
import { iconPathsFor } from "@/lib/category-icons";
import { formatRating, formatVisitDate } from "@/lib/format";
import { boundsOf, JUIZ_DE_FORA, MAP_WORKER_URL, PROTOTYPE_MAP_STYLES } from "@/lib/map-config";

import type { ProtoPlace } from "../dados";
import { PlacePhoto } from "../foto";
import { usePrototypeTheme } from "../quadro";

const text = strings.prototypes.map;
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export type PinStyle = "photos" | "pills";

/** A escolha do Victor (16/12/2026): as pílulas da B sobre o mapa da A, positron no claro e fiord no escuro. */
const STYLES = {
  photos: { light: PROTOTYPE_MAP_STYLES.positron, dark: PROTOTYPE_MAP_STYLES.fiord },
  pills: { light: PROTOTYPE_MAP_STYLES.positron, dark: PROTOTYPE_MAP_STYLES.fiord },
} as const;

const FIORD_PLACE_LAYERS = [
  "place_suburb",
  "place_village",
  "place_other",
  "place_town",
  "place_city",
  "place_city_large",
];

/** Caixa de cada pino grande na tela, em px: dois pinos grandes nunca se cobrem. */
const PIN_BOX = { photos: { width: 76, height: 92 }, pills: { width: 84, height: 44 } } as const;

/** Margem do enquadramento; no computador, a lista ocupa a esquerda. */
function framePadding(width: number) {
  return { top: 96, right: 48, bottom: 220, left: width >= 1024 ? 360 : 48 };
}

/**
 * Os lugares de nota maior ganham o pino grande; quem cairia por cima de um
 * deles vira um ponto pequeno. Assim nada cobre a nota.
 */
function pinSizes(map: MapLibreMap, places: readonly ProtoPlace[], style: PinStyle): Record<string, boolean> {
  const box = PIN_BOX[style];
  const taken: { x: number; y: number }[] = [];
  const big: Record<string, boolean> = {};
  for (const place of places) {
    const { x, y } = map.project(place.location);
    const free = taken.every((other) => Math.abs(other.x - x) >= box.width || Math.abs(other.y - y) >= box.height);
    if (free) taken.push({ x, y });
    big[place.id] = free;
  }
  return big;
}

export function PrototypeMap({ places, pinStyle }: { places: readonly ProtoPlace[]; pinStyle: PinStyle }) {
  const theme = usePrototypeTheme();
  const styleUrl = STYLES[pinStyle][theme];
  // A borda clara destaca o pino nos dois mapas: branca no claro, creme no escuro.
  const edge: Edge = theme === "dark" ? { border: "border-ink", fill: "bg-ink" } : { border: "border-surface", fill: "bg-surface" };

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const styleRef = useRef<string>(styleUrl);
  const [pinElements, setPinElements] = useState<Map<string, HTMLElement> | null>(null);
  const [big, setBig] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showList, setShowList] = useState(false);

  // Trocar o tema troca o estilo; os pinos são HTML e continuam no lugar.
  useEffect(() => {
    styleRef.current = styleUrl;
    mapRef.current?.setStyle(styleUrl);
  }, [styleUrl]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let map: MapLibreMap | undefined;

    import("maplibre-gl").then((lib) => {
      if (cancelled) return;
      lib.setWorkerUrl(MAP_WORKER_URL);
      const instance = new lib.Map({
        container,
        style: styleRef.current,
        center: JUIZ_DE_FORA.center,
        zoom: JUIZ_DE_FORA.zoom,
        attributionControl: { compact: false },
        locale: strings.map.controls,
      });
      map = instance;
      mapRef.current = instance;

      // Um elemento por lugar; o React desenha o pino dentro dele (createPortal).
      const elements = new Map<string, HTMLElement>();
      for (const place of places) {
        const element = document.createElement("div");
        elements.set(place.id, element);
        new lib.Marker({ element, anchor: "bottom" }).setLngLat(place.location).addTo(instance);
      }

      const bounds = boundsOf(places.map((place) => place.location));
      if (bounds) {
        instance.fitBounds(bounds, { padding: framePadding(container.clientWidth), maxZoom: 15, duration: 0 });
      }
      // A projeção já vale antes de o estilo carregar: os tamanhos saem certos desde a primeira pintura.
      const resize = () => setBig(pinSizes(instance, places, pinStyle));
      resize();
      instance.on("moveend", resize);
      instance.on("style.load", () => {
        // No fiord, o nome do bairro é azul sobre azul (2,4:1). Com a cor do texto do tema, 6,9:1.
        // O positron usa outros nomes de camada, então nada muda nele.
        for (const id of FIORD_PLACE_LAYERS) {
          if (instance.getLayer(id)) instance.setPaintProperty(id, "text-color", getComputedStyle(container).color);
        }
      });
      setPinElements(elements);
    });

    return () => {
      cancelled = true;
      mapRef.current = null;
      map?.remove();
    };
  }, [places, pinStyle]);

  const selected = places.find((place) => place.id === selectedId);

  function choose(place: ProtoPlace) {
    setSelectedId(place.id);
    setShowList(false);
    const map = mapRef.current;
    if (!map) return;
    // No celular, o cartão cobre a metade de baixo: o lugar sobe para aparecer acima dele.
    const desktop = map.getContainer().clientWidth >= 1024;
    map.easeTo({ center: place.location, zoom: Math.max(map.getZoom(), 15), offset: [0, desktop ? 0 : -150] });
  }

  return (
    <section className="absolute inset-0 isolate">
      <h1 className="sr-only">{strings.map.title}</h1>
      {/* Os pinos grandes ficam por cima dos pontos, e o escolhido por cima de todos. */}
      <div
        ref={containerRef}
        className="h-full w-full [&_.maplibregl-marker:has([data-pin=big])]:z-[1] [&_.maplibregl-marker:has([data-pin=big][aria-pressed=true])]:z-[2] [&_.maplibregl-ctrl-attrib]:bg-surface/85! [&_.maplibregl-ctrl-attrib]:text-ink! [&_.maplibregl-ctrl-attrib_a]:text-ink! [&_.maplibregl-ctrl-bottom-right]:mb-[calc(5.5rem+env(safe-area-inset-bottom))]"
      />

      {pinElements
        ? places.map((place) => {
            const element = pinElements.get(place.id);
            if (!element) return null;
            const pin =
              pinStyle === "photos" ? (
                <PhotoPin place={place} big={big[place.id] ?? true} edge={edge} selected={place.id === selectedId} onSelect={() => choose(place)} />
              ) : (
                <PillPin place={place} big={big[place.id] ?? true} edge={edge} selected={place.id === selectedId} onSelect={() => choose(place)} />
              );
            return createPortal(pin, element, place.id);
          })
        : null}

      <div className="pointer-events-none absolute top-0 left-0 z-20 flex items-center gap-2 p-4">
        <p className="pointer-events-auto flex min-h-11 items-center rounded-control border border-line bg-surface px-4 text-sm font-semibold text-ink">
          {text.summary(strings.map.places(places.length))}
        </p>
        <button
          type="button"
          aria-expanded={showList}
          aria-controls="prototype-map-list"
          onClick={() => setShowList((open) => !open)}
          className={`pointer-events-auto min-h-11 rounded-control border border-line bg-surface px-4 text-sm font-semibold text-ink lg:hidden ${focusRing}`}
        >
          {showList ? text.showMap : text.showList}
        </button>
      </div>

      {/* A alternativa em lista (seção 13). No computador, fica sempre à esquerda. */}
      <div
        id="prototype-map-list"
        className={`${showList ? "block" : "hidden"} absolute inset-x-0 top-[4.75rem] bottom-0 z-10 overflow-y-auto bg-canvas px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:inset-x-auto lg:top-20 lg:bottom-6 lg:left-4 lg:block lg:w-80 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:p-2`}
      >
        <h2 className="px-2 pt-2 pb-1 text-sm font-semibold text-ink-muted">{text.listTitle}</h2>
        <ul className="flex flex-col">
          {places.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                aria-pressed={place.id === selectedId}
                onClick={() => choose(place)}
                className={`flex w-full items-center gap-3 rounded-2xl p-2 text-left aria-pressed:bg-glow ${focusRing}`}
              >
                <PlacePhoto
                  photo={place.photo}
                  category={place.category}
                  name={place.name}
                  sizes="48px"
                  thumb
                  decorative
                  className="size-12 shrink-0 rounded-xl"
                  iconClassName="size-5"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{place.name}</span>
                  <span className="block text-sm text-ink-muted">{categoryLabel(place.category)}</span>
                </span>
                <RatingPill rating={place.rating} />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {selected ? <PlaceSheet place={selected} onClose={() => setSelectedId(null)} /> : null}
    </section>
  );
}

type Edge = { border: string; fill: string };

type PinProps = { place: ProtoPlace; big: boolean; edge: Edge; selected: boolean; onSelect: () => void };

function pinLabel(place: ProtoPlace) {
  return text.pinLabel(place.name, formatRating(place.rating));
}

/** Ponto pequeno, para quem não cabe como pino grande. A área de toque continua com 44 px. */
function Dot({ place, edge, selected, onSelect }: Omit<PinProps, "big">) {
  return (
    <button
      type="button"
      aria-label={pinLabel(place)}
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex size-11 cursor-pointer items-end justify-center pb-0.5 ${focusRing}`}
    >
      <span className={`size-3.5 rounded-full border-2 bg-accent ${edge.border} ${selected ? "shadow-glow" : ""}`} />
    </button>
  );
}

function PhotoPin({ place, big, edge, selected, onSelect }: PinProps) {
  if (!big && !selected) return <Dot place={place} edge={edge} selected={selected} onSelect={onSelect} />;
  return (
    <button
      type="button"
      data-pin="big"
      aria-label={pinLabel(place)}
      aria-pressed={selected}
      onClick={onSelect}
      className={`group flex cursor-pointer flex-col items-center rounded-2xl ${focusRing}`}
    >
      <span
        className={`relative block size-16 overflow-hidden rounded-2xl border-2 bg-surface ${selected ? "border-accent shadow-glow" : edge.border}`}
      >
        <PlacePhoto
          photo={place.photo}
          category={place.category}
          name={place.name}
          sizes="64px"
          thumb
          decorative
          className="size-full"
          iconClassName="size-6"
        />
        <span className="absolute bottom-1 left-1 rounded-control bg-accent px-1.5 text-xs leading-5 font-semibold text-on-accent">
          {formatRating(place.rating)}
        </span>
      </span>
      <span aria-hidden="true" className={`-mt-2 size-3 rotate-45 ${selected ? "bg-accent" : edge.fill}`} />
    </button>
  );
}

function PillPin({ place, big, edge, selected, onSelect }: PinProps) {
  if (!big && !selected) return <Dot place={place} edge={edge} selected={selected} onSelect={onSelect} />;
  return (
    <button
      type="button"
      data-pin="big"
      aria-label={pinLabel(place)}
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex min-h-11 cursor-pointer items-end rounded-control ${focusRing}`}
    >
      <span
        className={`flex items-center gap-1 rounded-control border-2 bg-accent py-0.5 pr-2.5 pl-0.5 text-sm font-semibold text-on-accent ${edge.border} ${selected ? "shadow-glow" : ""}`}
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
    </button>
  );
}

/** O lugar escolhido, com a foto grande. No computador, fica à direita. */
function PlaceSheet({ place, onClose }: { place: ProtoPlace; onClose: () => void }) {
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-[calc(7.75rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-sm lg:inset-x-auto lg:top-20 lg:right-4 lg:bottom-auto lg:w-96">
      <article className="pointer-events-auto relative overflow-hidden rounded-card border border-line bg-surface text-ink">
        <PlacePhoto
          photo={place.photo}
          category={place.category}
          name={place.name}
          sizes="(min-width: 1024px) 384px, 100vw"
          className="aspect-[16/9] w-full"
          iconClassName="size-12"
        />
        <div className="flex items-start gap-3 p-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg leading-tight font-semibold">{place.name}</h2>
            <p className="text-sm text-ink-muted">{categoryLabel(place.category)}</p>
            <p className="mt-2 text-sm text-ink-muted">{strings.map.visitedOn(formatVisitDate(place.lastVisitedOn))}</p>
            {place.visitCount > 1 ? <p className="text-sm text-ink-muted">{strings.map.visits(place.visitCount)}</p> : null}
          </div>
          <RatingPill rating={place.rating} />
        </div>
        <button
          type="button"
          aria-label={text.close}
          onClick={onClose}
          className={`absolute top-2 right-2 flex size-11 items-center justify-center rounded-full bg-surface text-2xl text-ink ${focusRing}`}
        >
          <span aria-hidden="true">×</span>
        </button>
      </article>
    </div>
  );
}

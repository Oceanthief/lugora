"use client";

// Client Component: o MapLibre desenha o mapa no navegador (WebGL).

import "maplibre-gl/dist/maplibre-gl.css";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from "react";

import { strings } from "@/content/pt-BR";
import { makeLabelsReadable, MAP_STYLES, MAP_WORKER_URL, type MapCamera } from "@/lib/map-config";
import type { Position } from "@/lib/places";
import { useColorScheme } from "@/lib/use-color-scheme";

const text = strings.register.newPlace;

export type PickedView = Position & { zoom: number };

export type PlacePickerHandle = {
  /**
   * Para o mapa onde ele está e, se a pessoa já mexeu nele, avisa o ponto por `onMove` na mesma hora.
   * Depois de arrastar, o mapa ainda desliza um pouco, e o ponto só chegaria no fim.
   */
  stop: () => void;
};

function viewOf(map: MapLibreMap): PickedView {
  const { lng, lat } = map.getCenter().wrap();
  return { latitude: lat, longitude: lng, zoom: map.getZoom() };
}

/**
 * Marca um ponto: o pino fica parado no meio, e quem se mexe é o mapa. No
 * celular, isso é mais fácil do que arrastar um pino debaixo do dedo. Pelo
 * teclado, as setas movem o mapa, e + e - aproximam e afastam.
 *
 * `start` só vale quando o mapa abre. `target` leva o mapa para outro lugar (o GPS, por exemplo). `onMove` só
 * avisa o que a pessoa mexeu: o mapa parado no início não é uma escolha.
 */
export function PlacePicker({
  ref,
  start,
  target,
  onMove,
}: {
  ref?: Ref<PlacePickerHandle>;
  start: MapCamera;
  target: MapCamera | null;
  onMove: (view: PickedView) => void;
}) {
  const scheme = useColorScheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  // O tema do estilo que está no mapa, para trocar só quando o tema mudar.
  const styleSchemeRef = useRef(scheme);
  // O Next esconde a tela ao trocar de aba e desmonta o mapa: a câmera fica aqui para ele voltar igual.
  const cameraRef = useRef<MapCamera>(start);
  const [unavailable, setUnavailable] = useState(false);

  // O mapa parado no início não é uma escolha: só vale depois que a pessoa mexe.
  const movedByPerson = useRef(false);

  useImperativeHandle(ref, () => ({
    stop() {
      const map = mapRef.current;
      if (!map) return;
      // Parado logo depois de soltar o dedo, o mapa não avisa o fim do movimento: o centro é lido aqui.
      map.stop();
      if (movedByPerson.current) onMove(viewOf(map));
    },
  }));

  const handleMove = useEffectEvent((map: MapLibreMap, byPerson: boolean) => {
    const view = viewOf(map);
    cameraRef.current = { center: [view.longitude, view.latitude], zoom: view.zoom };
    if (byPerson) onMove(view);
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: MapLibreMap | undefined;
    let cancelled = false;

    import("maplibre-gl")
      .then((lib) => {
        if (cancelled) return;
        lib.setWorkerUrl(MAP_WORKER_URL);
        const instance = new lib.Map({
          container,
          style: MAP_STYLES[styleSchemeRef.current],
          ...cameraRef.current,
          // O mapa não gira: girado, o "em cima do lugar" fica mais difícil.
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          attributionControl: { compact: false },
          locale: { ...strings.map.controls, "Map.Title": text.mapLabel },
        });
        map = instance;
        mapRef.current = instance;
        instance.touchZoomRotate.disableRotation();
        // O mapa base acompanha o tema; no escuro, os nomes dos bairros ganham a cor do texto.
        instance.on("style.load", () => makeLabelsReadable(instance, getComputedStyle(container).color));
        instance.addControl(new lib.NavigationControl({ showCompass: false }), "top-left");
        // Só um gesto, uma tecla ou um botão trazem o evento original; ajustar o tamanho da tela, não.
        instance.on("movestart", (event) => {
          if (event.originalEvent) movedByPerson.current = true;
        });
        instance.on("moveend", (event) => handleMove(instance, Boolean(event.originalEvent)));
      })
      // Sem WebGL, o mapa não abre; a pessoa ainda pode usar a localização.
      .catch(() => setUnavailable(true));

    return () => {
      cancelled = true;
      mapRef.current = null;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    if (styleSchemeRef.current === scheme) return;
    styleSchemeRef.current = scheme;
    mapRef.current?.setStyle(MAP_STYLES[scheme], { diff: false });
  }, [scheme]);

  useEffect(() => {
    if (!target) return;
    cameraRef.current = target;
    mapRef.current?.jumpTo(target);
  }, [target]);

  return (
    <div className="relative mt-2 h-72 overflow-hidden rounded-card border border-line">
      {/* A atribuição segue o tema. O "!" vence o CSS do MapLibre, que fica fora das camadas do Tailwind. */}
      <div
        ref={containerRef}
        className="h-full w-full text-ink [&_.maplibregl-ctrl-attrib]:bg-surface/85! [&_.maplibregl-ctrl-attrib]:text-ink! [&_.maplibregl-ctrl-attrib_a]:text-ink!"
      />
      {unavailable ? (
        <p className="absolute inset-0 flex items-center bg-surface p-4 text-sm text-ink-muted">{text.mapUnavailable}</p>
      ) : (
        // A ponta do pino fica exatamente no meio do mapa.
        <svg
          aria-hidden="true"
          viewBox="0 0 24 32"
          className="pointer-events-none absolute top-1/2 left-1/2 h-12 w-9 -translate-x-1/2 -translate-y-full"
        >
          <path
            d="M12 31.5S2 19.5 2 12a10 10 0 1 1 20 0c0 7.5-10 19.5-10 19.5Z"
            strokeWidth="1.5"
            className="fill-accent stroke-surface"
          />
          <circle cx="12" cy="12" r="4" className="fill-on-accent" />
        </svg>
      )}
    </div>
  );
}

"use client";

// Client Component: a aba escolhida, a lista aberta, o lugar escolhido e o
// "Encerrar viagem" mudam a tela na hora, no navegador. Os dados chegam
// prontos do servidor.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { closeTrip } from "@/app/registrar/actions";
import { CategoryIcon } from "@/components/category-icon";
import { ClosedBadge } from "@/components/place-option";
import { RatingPill } from "@/components/rating-pill";
import { Confirmable } from "@/components/saved-visit";
import { cityName, selectionKey, VisitMap, type MapSelection, type VisitMapHandle } from "@/components/visit-map";
import { strings } from "@/content/pt-BR";
import { categoryLabel } from "@/lib/category-label";
import { formatVisitDate } from "@/lib/format";
import {
  levelRanges,
  markedCitiesInTab,
  placesInTab,
  summarizeCities,
  type CitySummary,
  type MapTab,
} from "@/lib/map-levels";
import { cityPlace, type MarkedCity } from "@/lib/marked-cities";
import type { MyVisitedPlace } from "@/lib/visited-places";

const text = strings.map;
const tripText = strings.register.saved;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const card = "pointer-events-auto rounded-card border border-line bg-surface p-4";

const TABS: readonly MapTab[] = ["home", "trips"];

const LEVEL_FILL = ["bg-level-1", "bg-level-2", "bg-level-3", "bg-level-4"] as const;

export function MapView({
  userId,
  places,
  markedCities,
  homeCityId,
  levels,
  openTrip,
}: {
  userId: string;
  places: readonly MyVisitedPlace[];
  /** As cidades marcadas em "Já estive", com ou sem lugar registrado. */
  markedCities: readonly MarkedCity[];
  homeCityId: string | null;
  levels: readonly number[];
  openTrip: { id: string; closesOn: string } | null;
}) {
  const isEmpty = (option: MapTab) =>
    placesInTab(places, option).length === 0 &&
    markedCitiesInTab(markedCities, places, homeCityId, option).length === 0;

  // Até a pessoa escolher uma aba, o mapa abre em Minha cidade, a não ser que só haja viagens.
  const [chosenTab, setChosenTab] = useState<MapTab | null>(null);
  const tab = chosenTab ?? (isEmpty("home") && !isEmpty("trips") ? "trips" : "home");
  const [showList, setShowList] = useState(false);
  const [selection, setSelection] = useState<MapSelection | null>(null);
  const mapRef = useRef<VisitMapHandle>(null);
  // Quem abriu o cartão recebe o foco de volta quando ele fecha.
  const opener = useRef<HTMLElement | null>(null);

  // A faixa conta todos os lugares distintos da cidade (seção 7.4).
  const cities = useMemo(() => summarizeCities(places, levels), [places, levels]);
  const tabPlaces = useMemo(() => placesInTab(places, tab), [places, tab]);
  const tabCities = useMemo(() => {
    const ids = new Set(tabPlaces.map((place) => place.city.id));
    return cities.filter((city) => ids.has(city.id));
  }, [cities, tabPlaces]);
  const tabMarkedCities = useMemo(
    () => markedCitiesInTab(markedCities, places, homeCityId, tab),
    [markedCities, places, homeCityId, tab],
  );

  const mapIsEmpty = places.length === 0 && markedCities.length === 0;
  const tabIsEmpty = tabPlaces.length === 0 && tabMarkedCities.length === 0;

  // O cartão mostra o que está salvo agora: se o lugar sumiu da aba, ele fecha.
  const shown = selection && stillInTab(selection, tabPlaces, tabCities, tabMarkedCities) ? selection : null;

  function select(next: MapSelection) {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelection(next);
  }

  function close() {
    setSelection(null);
    opener.current?.focus();
  }

  function chooseTab(option: MapTab) {
    setChosenTab(option);
    setSelection(null);
  }

  // Na lista, escolher um lugar volta ao mapa, já nele.
  function showOnMap(place: MyVisitedPlace) {
    const next: MapSelection = { kind: "place", place };
    setShowList(false);
    opener.current = null;
    setSelection(next);
    mapRef.current?.show(next);
  }

  return (
    <>
      <VisitMap
        ref={mapRef}
        places={tabPlaces}
        cities={tabCities}
        markedCities={tabMarkedCities}
        tab={tab}
        selectedKey={shown ? selectionKey(shown) : null}
        onSelect={select}
        onBackgroundClick={() => setSelection(null)}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-4">
        <div role="group" aria-label={text.tabsLabel} className="pointer-events-auto flex rounded-control border border-line bg-surface p-1">
          {TABS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={tab === option}
              onClick={() => chooseTab(option)}
              className={`min-h-11 rounded-control px-4 text-sm font-semibold text-ink aria-pressed:bg-glow aria-pressed:text-on-glow ${focusRing}`}
            >
              {text.tabs[option]}
            </button>
          ))}
        </div>
        {/* No computador, a lista fica sempre à vista. */}
        {!mapIsEmpty ? (
          <button
            type="button"
            aria-expanded={showList}
            aria-controls="map-list"
            onClick={() => setShowList((open) => !open)}
            className={`pointer-events-auto min-h-11 shrink-0 rounded-control border border-line bg-surface px-4 text-sm font-semibold lg:hidden ${focusRing}`}
          >
            {showList ? text.showMap : text.showList}
          </button>
        ) : null}
      </div>

      {/* A alternativa em lista (seção 13): as mesmas cidades e lugares da aba, em texto. */}
      {!mapIsEmpty ? (
        <div
          id="map-list"
          className={`${showList ? "block" : "hidden"} absolute inset-x-0 top-[4.75rem] bottom-0 z-10 overflow-y-auto bg-canvas px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:inset-x-auto lg:top-20 lg:bottom-6 lg:left-4 lg:block lg:w-80 lg:rounded-card lg:border lg:border-line lg:px-3 lg:pb-3`}
        >
          <PlacesList
            tab={tab}
            places={tabPlaces}
            cities={tabCities}
            markedCities={tabMarkedCities}
            selectedKey={shown ? selectionKey(shown) : null}
            onChoose={showOnMap}
          />
        </div>
      ) : null}

      <div
        className={`pointer-events-none absolute inset-x-4 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-sm flex-col gap-2 lg:left-[22rem] ${showList ? "hidden lg:flex" : "flex"}`}
      >
        {mapIsEmpty ? (
          <div className={card}>
            <h2 className="font-semibold">{text.emptyTitle}</h2>
            <p className="mt-1 text-sm text-ink-muted">{text.emptyText}</p>
            <Link
              href="/registrar"
              className={`mt-3 flex min-h-11 items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-on-accent ${focusRing}`}
            >
              {text.emptyAction}
            </Link>
            <Link
              href="/perfil/ja-estive"
              className={`mt-2 flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
            >
              {text.emptyMarkCities}
            </Link>
          </div>
        ) : tabIsEmpty ? (
          <p className={`${card} text-sm`}>{text.emptyTab[tab]}</p>
        ) : null}

        {/* No celular, o cartão do lugar ocupa o lugar da viagem e da legenda; no computador, ele fica à direita. */}
        {tab === "trips" && openTrip ? (
          <div className={shown ? "hidden lg:block" : undefined}>
            <TripCard userId={userId} trip={openTrip} />
          </div>
        ) : null}

        {!mapIsEmpty ? (
          <div className={shown ? "hidden lg:block" : undefined}>
            <Legend levels={levels} />
          </div>
        ) : null}
      </div>

      {shown ? <SelectionCard selection={shown} onClose={close} /> : null}
    </>
  );
}

function stillInTab(
  selection: MapSelection,
  places: readonly MyVisitedPlace[],
  cities: readonly CitySummary[],
  markedCities: readonly MarkedCity[],
): boolean {
  const id = selection.kind === "place" ? selection.place.id : selection.city.id;
  const items = selection.kind === "place" ? places : selection.kind === "city" ? cities : markedCities;
  return items.some((item) => item.id === id);
}

/**
 * O que foi tocado no mapa: no celular, embaixo; no computador, à direita
 * (identidade.md). Ao abrir, o foco vai para o título; Esc fecha.
 */
function SelectionCard({ selection, onClose }: { selection: MapSelection; onClose: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const key = selectionKey(selection);

  useEffect(() => {
    titleRef.current?.focus();
  }, [key]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-sm lg:inset-x-auto lg:top-20 lg:right-4 lg:bottom-auto lg:w-96">
      <section aria-labelledby="map-selection" className={`${card} relative`}>
        {selection.kind === "place" ? (
          <div className="flex items-start gap-3 pr-10">
            <CategoryIcon category={selection.place.category} />
            <div className="min-w-0 flex-1">
              <h2 id="map-selection" ref={titleRef} tabIndex={-1} className="text-lg leading-tight font-semibold break-words outline-none">
                {selection.place.name}
              </h2>
              <p className="text-sm text-ink-muted">{categoryLabel(selection.place.category)}</p>
              <p className="mt-2 text-sm text-ink-muted">{text.visitedOn(formatVisitDate(selection.place.lastVisitedOn))}</p>
              {selection.place.visitCount > 1 ? (
                <p className="text-sm text-ink-muted">{text.visits(selection.place.visitCount)}</p>
              ) : null}
              {selection.place.isClosed ? <ClosedBadge /> : null}
            </div>
            <RatingPill rating={selection.place.rating} />
          </div>
        ) : (
          <div className="flex items-start gap-3 pr-10">
            {selection.kind === "city" ? <LevelSwatch level={selection.city.level} /> : <MarkedSwatch />}
            <div className="min-w-0 flex-1">
              <h2 id="map-selection" ref={titleRef} tabIndex={-1} className="text-lg leading-tight font-semibold break-words outline-none">
                {selection.kind === "city" ? cityName(selection.city) : selection.city.name}
              </h2>
              {selection.kind === "marked" ? <p className="text-sm text-ink-muted">{cityPlace(selection.city)}</p> : null}
              <p className="mt-2 text-sm font-semibold text-accent">
                {selection.kind === "city" ? text.places(selection.city.places) : text.marked}
              </p>
              {selection.kind === "city" ? <p className="text-sm text-ink-muted">{text.zoomForPlaces}</p> : null}
            </div>
          </div>
        )}
        <button
          type="button"
          aria-label={text.closeCard}
          onClick={onClose}
          className={`absolute top-2 right-2 flex size-11 items-center justify-center rounded-full text-ink-muted ${focusRing}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </section>
    </div>
  );
}

/** A legenda fica sempre à vista (seção 7.4), com as mesmas cores do mapa, nos dois temas. */
function Legend({ levels }: { levels: readonly number[] }) {
  return (
    <div className={`${card} py-3`}>
      <h2 className="text-xs font-semibold">{text.legendTitle}</h2>
      <ul className="mt-2 grid grid-cols-5 gap-1">
        <li className="flex flex-col items-center gap-1 text-center text-xs">
          <MarkedSwatch />
          {text.marked}
        </li>
        {levelRanges(levels).map(([from, to], index) => (
          <li key={from} className="flex flex-col items-center gap-1 text-center text-xs">
            <LevelSwatch level={index + 1} />
            {text.levelRange(from, to)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LevelSwatch({ level }: { level: number }) {
  return <span aria-hidden="true" className={`size-5 shrink-0 rounded-full border-[1.5px] border-ink ${LEVEL_FILL[level - 1]}`} />;
}

/** Menor que as faixas e sem número, como no mapa: a diferença não depende só da cor. */
function MarkedSwatch() {
  return (
    <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center">
      <span className="size-3.5 rounded-full border-[1.5px] border-ink bg-marked" />
    </span>
  );
}

function TripCard({ userId, trip }: { userId: string; trip: { id: string; closesOn: string } }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    if (pending) return;
    setFailed(false);
    startTransition(async () => {
      const result = await closeTrip(trip.id, userId);
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      setOpen(false);
      // Deu certo: o servidor manda a tela de novo, já sem a viagem aberta.
      if (!result.ok) setFailed(true);
    });
  }

  return (
    <div className={card}>
      <h2 className="font-semibold">{text.trip.title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{text.trip.text(formatVisitDate(trip.closesOn))}</p>
      <Confirmable
        label={tripText.closeTrip}
        warning={tripText.closeTripWarning}
        confirm={tripText.closeTripConfirm}
        open={open}
        pending={pending}
        onOpen={() => setOpen(true)}
        onCancel={() => setOpen(false)}
        onConfirm={confirm}
      />
      <p role="status" className="mt-2 text-sm font-medium text-danger">
        {failed ? tripText.actionFailed : ""}
      </p>
    </div>
  );
}

function PlacesList({
  tab,
  places,
  cities,
  markedCities,
  selectedKey,
  onChoose,
}: {
  tab: MapTab;
  places: readonly MyVisitedPlace[];
  cities: readonly CitySummary[];
  markedCities: readonly MarkedCity[];
  selectedKey: string | null;
  onChoose: (place: MyVisitedPlace) => void;
}) {
  return (
    <div className="mx-auto max-w-md">
      <h2 className="sr-only">{text.placesList}</h2>
      {cities.length === 0 && markedCities.length === 0 ? (
        <p className="mt-4 text-ink-muted lg:mt-2">{text.emptyTab[tab]}</p>
      ) : null}
      {cities.map((city) => (
        <section key={city.id} aria-labelledby={`city-${city.id}`} className="mt-4 rounded-card bg-surface p-4 lg:mt-1 lg:p-2">
          <h3 id={`city-${city.id}`} className="flex items-center gap-2 text-lg font-semibold">
            <LevelSwatch level={city.level} />
            {cityName(city)}
          </h3>
          <p className="text-sm text-ink-muted">{text.places(city.places)}</p>
          <ul className="mt-2 flex flex-col">
            {places
              .filter((place) => place.city.id === city.id)
              .map((place) => (
                <li key={place.id}>
                  {/* Leva ao lugar no mapa e abre o cartão dele. */}
                  <button
                    type="button"
                    aria-pressed={selectedKey === `place:${place.id}`}
                    onClick={() => onChoose(place)}
                    className={`-mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-2xl p-2 text-left aria-pressed:bg-glow aria-pressed:text-on-glow ${focusRing}`}
                  >
                    <CategoryIcon category={place.category} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium break-words">{place.name}</span>
                      <span className="block text-sm text-ink-muted">{categoryLabel(place.category)}</span>
                      <span className="block text-sm text-ink-muted">{text.visitedOn(formatVisitDate(place.lastVisitedOn))}</span>
                      {place.visitCount > 1 ? (
                        <span className="block text-sm text-ink-muted">{text.visits(place.visitCount)}</span>
                      ) : null}
                      {place.isClosed ? <ClosedBadge /> : null}
                    </span>
                    <RatingPill rating={place.rating} />
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {markedCities.length > 0 ? (
        <section aria-labelledby="marked-cities" className="mt-4 rounded-card bg-surface p-4 lg:mt-1 lg:p-2">
          <h3 id="marked-cities" className="flex items-center gap-2 text-lg font-semibold">
            <MarkedSwatch />
            {text.marked}
          </h3>
          <ul className="mt-2 flex flex-col gap-2">
            {markedCities.map((city) => (
              <li key={city.id}>
                <p className="font-medium break-words">{city.name}</p>
                <p className="text-sm text-ink-muted">{cityPlace(city)}</p>
              </li>
            ))}
          </ul>
          <Link href="/perfil/ja-estive" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline">
            {text.markedEdit}
          </Link>
        </section>
      ) : null}
    </div>
  );
}

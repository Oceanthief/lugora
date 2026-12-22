"use client";

// Client Component: a lista muda enquanto a pessoa digita, e o GPS só existe no
// navegador. Quem fala com o banco é a Server Action, no servidor.

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { nearbyPlaces, searchPlaces } from "@/app/registrar/actions";
import { NewPlaceForm } from "@/components/new-place-form";
import { PlaceOption } from "@/components/place-option";
import { strings } from "@/content/pt-BR";
import type { DevicePosition, NewPlace } from "@/lib/new-place";
import { PLACE_SEARCH_MIN_LENGTH, type PlaceResult, type Position } from "@/lib/places";

const text = strings.register;

const SEARCH_DELAY_MS = 250;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

type SearchStatus = "idle" | "searching" | "done" | "failed";
type LocationStatus = "idle" | "locating" | "on" | "failed";
/** De onde veio a posição da lista de perto: o GPS do aparelho ou o da foto. */
type NearbySource = "device" | "photo";

export function PlaceSearch({
  userId,
  canUseLocation,
  photoPosition = null,
  selected,
  onSelect,
  newPlace = null,
  onCreate,
  fieldClass,
  invalid,
  describedBy,
}: {
  userId: string;
  canUseLocation: boolean;
  /** Onde a foto foi tirada. Só chega aqui com o consentimento de localização, como o GPS do aparelho. */
  photoPosition?: Position | null;
  selected: PlaceResult | null;
  onSelect: (place: PlaceResult | null) => void;
  /** O lugar novo já preenchido, à espera de salvar a visita. */
  newPlace?: NewPlace | null;
  /** Sem esta função, a busca não oferece criar lugar: ele só nasce junto com uma visita (D6). */
  onCreate?: (place: NewPlace) => void;
  fieldClass: string;
  invalid: boolean;
  describedBy?: string;
}) {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");
  // Fica só na memória desta tela: nada guarda onde a pessoa estava.
  const position = useRef<DevicePosition | null>(null);
  // "Perto de você": aparece com o GPS ligado enquanto nada está digitado.
  const [nearby, setNearby] = useState<PlaceResult[]>([]);
  const [nearbyStatus, setNearbyStatus] = useState<SearchStatus>("idle");
  const [nearbySource, setNearbySource] = useState<NearbySource>("device");
  // "Não achei o lugar": guarda o nome digitado e a posição de quando o formulário abriu.
  const [creating, setCreating] = useState<{ name: string; device: DevicePosition | null } | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Uma resposta lenta não pode sobrescrever a de uma busca mais nova.
  const lastRequest = useRef(0);
  const lastNearby = useRef(0);

  function search(value: string, delay: number) {
    if (timer.current) clearTimeout(timer.current);
    lastRequest.current += 1;

    if (value.trim().length < PLACE_SEARCH_MIN_LENGTH) {
      setPlaces([]);
      setStatus("idle");
      return;
    }

    setStatus("searching");
    const request = lastRequest.current;
    timer.current = setTimeout(async () => {
      const result = await searchPlaces(value, canUseLocation ? positionOnly(position.current) : null, userId);
      // A sessão mudou em outra aba: recarregar apaga o que esta aba guarda de quem saiu.
      if (result.sessionChanged) {
        window.location.reload();
        return;
      }
      if (request !== lastRequest.current) return;
      setPlaces(result.places);
      setStatus(result.failed ? "failed" : "done");
    }, delay);
  }

  function handleChange(value: string) {
    setQuery(value);
    search(value, SEARCH_DELAY_MS);
  }

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("failed");
      return;
    }
    setLocationStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const current = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
        position.current = current;
        setLocationStatus("on");
        // Refaz a busca para trazer as distâncias do que já está na tela.
        search(query, 0);
        void loadNearby(current, "device");
      },
      () => setLocationStatus("failed"),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  async function loadNearby(current: Position, source: NearbySource) {
    lastNearby.current += 1;
    const request = lastNearby.current;
    setNearbySource(source);
    setNearbyStatus("searching");
    const result = await nearbyPlaces({ latitude: current.latitude, longitude: current.longitude }, userId);
    if (result.sessionChanged) {
      window.location.reload();
      return;
    }
    // A lista mais nova vale: a da foto não apaga a do GPS pedida depois, e vice-versa.
    if (request !== lastNearby.current) return;
    setNearby(result.places);
    setNearbyStatus(result.failed ? "failed" : "done");
  }

  // A foto com GPS traz a lista de perto de onde ela foi tirada. A posição não é guardada.
  const loadPhotoNearby = useEffectEvent((position: Position) => {
    if (canUseLocation) void loadNearby(position, "photo");
  });
  useEffect(() => {
    if (photoPosition) loadPhotoNearby(photoPosition);
  }, [photoPosition]);

  // Digitou: vale a busca. Apagou: a lista de perto volta, sem pedir de novo ao banco.
  const showingNearby = query.trim().length < PLACE_SEARCH_MIN_LENGTH && nearbyStatus !== "idle";
  const fromPhoto = nearbySource === "photo";
  const list = showingNearby ? nearby : places;

  function clearSearch() {
    setCreating(null);
    setQuery("");
    setPlaces([]);
    setStatus("idle");
  }

  function choose(place: PlaceResult) {
    onSelect(place);
    clearSearch();
  }

  // Só depois de procurar: quem ainda não buscou pode estar criando um lugar que já existe.
  const searched = showingNearby ? nearbyStatus === "done" : status === "done";
  const chosen = newPlace
    ? { name: newPlace.name, detail: text.newPlace.selected(strings.categories[newPlace.category]) }
    : selected
      ? { name: selected.name, detail: selected.address ?? text.placeNoAddress }
      : null;

  if (creating && onCreate) {
    return (
      <NewPlaceForm
        userId={userId}
        canUseLocation={canUseLocation}
        initialName={creating.name}
        initialDevice={creating.device}
        fieldClass={fieldClass}
        onCreate={(place) => {
          onCreate(place);
          clearSearch();
        }}
        onChooseExisting={choose}
        onCancel={() => setCreating(null)}
      />
    );
  }

  return (
    <div>
      <label htmlFor="place" className="font-medium">
        {text.place}
      </label>

      {chosen ? (
        <div className="mt-2 flex items-center justify-between gap-3 rounded-control border border-accent bg-surface px-4 py-2">
          <span className="min-w-0">
            <span className="block font-medium break-words">{chosen.name}</span>
            <span className="block text-sm text-ink-muted break-words">{chosen.detail}</span>
          </span>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className={`min-h-11 shrink-0 rounded-control px-2 text-sm font-semibold text-ink-muted underline ${focusRing}`}
          >
            {text.placeChange}
          </button>
        </div>
      ) : (
        <>
          <input
            id="place"
            type="text"
            value={query}
            onChange={(event) => handleChange(event.target.value)}
            onKeyDown={(event) => {
              // Enter aqui é buscar, não enviar o formulário inteiro.
              if (event.key === "Enter") event.preventDefault();
            }}
            autoComplete="off"
            placeholder={text.placePlaceholder}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={describedBy}
            className={fieldClass}
          />

          {canUseLocation ? (
            <div className="mt-2">
              {locationStatus === "idle" || locationStatus === "failed" ? (
                <button
                  type="button"
                  onClick={requestLocation}
                  className={`min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
                >
                  {text.useLocation}
                </button>
              ) : null}
              <p role="status" className="mt-1 text-sm text-ink-muted">
                {locationText(locationStatus)}
              </p>
            </div>
          ) : null}

          {showingNearby ? (
            <h2 id="nearby-title" className="mt-4 text-sm font-semibold">
              {fromPhoto ? text.photos.nearbyTitle : text.nearbyTitle}
            </h2>
          ) : null}

          {list.length > 0 ? (
            <ul aria-labelledby={showingNearby ? "nearby-title" : undefined} className="mt-2 flex flex-col gap-1">
              {list.map((place) => (
                <li key={place.id}>
                  <PlaceOption
                    place={place}
                    onChoose={choose}
                    distanceText={showingNearby && fromPhoto ? text.photos.distance : undefined}
                  />
                </li>
              ))}
            </ul>
          ) : null}

          {/* Leitores de tela anunciam o resultado da busca. */}
          <p role="status" className="mt-2 text-sm text-ink-muted">
            {showingNearby
              ? nearbyText(nearbyStatus, nearby.length, nearbySource)
              : statusText(status, places.length)}
          </p>
          {list.length > 0 ? <p className="mt-1 text-xs text-ink-muted">{text.placeCredit}</p> : null}

          {onCreate && searched ? (
            <button
              type="button"
              onClick={() => setCreating({ name: query, device: canUseLocation ? position.current : null })}
              className={`mt-3 min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
            >
              {text.newPlace.open}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

/** A margem de erro do GPS não interessa à busca: só vai a posição. */
function positionOnly(device: DevicePosition | null): Position | null {
  return device ? { latitude: device.latitude, longitude: device.longitude } : null;
}

function statusText(status: SearchStatus, found: number): string {
  if (status === "searching") return text.placeSearching;
  if (status === "failed") return text.placeSearchFailed;
  if (status === "done") return found === 0 ? text.placeNotFound : text.placeFound(found);
  return "";
}

function nearbyText(status: SearchStatus, found: number, source: NearbySource): string {
  const words = source === "photo" ? text.photos : text;
  if (status === "searching") return words.nearbySearching;
  if (status === "failed") return words.nearbyFailed;
  if (status === "done") return found === 0 ? words.nearbyNone : words.nearbyFound(found);
  return "";
}

function locationText(status: LocationStatus): string {
  if (status === "locating") return text.locating;
  if (status === "on") return text.locationOn;
  if (status === "failed") return text.locationFailed;
  return "";
}

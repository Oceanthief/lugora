"use client";

// Client Component: o mapa, o GPS e a pergunta "Você quis dizer…?" reagem a cada
// toque. Nada é gravado aqui: o lugar nasce junto com a visita, ao salvar.

import { useEffect, useRef, useState, useTransition } from "react";

import { similarPlaces } from "@/app/registrar/actions";
import { PlaceOption } from "@/components/place-option";
import { PlacePicker, type PickedView, type PlacePickerHandle } from "@/components/place-picker";
import { strings } from "@/content/pt-BR";
import { isNewPlaceCategory, newPlaceCategoryGroups, type NewPlaceCategoryGroup } from "@/lib/categories";
import { JUIZ_DE_FORA, type MapCamera } from "@/lib/map-config";
import {
  cleanPlaceName,
  NEW_PLACE_NAME_MAX_LENGTH,
  validateNewPlace,
  verifiablePosition,
  type DevicePosition,
  type NewPlace,
  type NewPlaceError,
  type NewPlaceErrors,
} from "@/lib/new-place";
import type { PlaceResult } from "@/lib/places";

const text = strings.register.newPlace;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const secondaryButton = `min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`;
const primaryButton = `min-h-11 rounded-control bg-accent px-5 text-sm font-semibold text-on-accent aria-disabled:opacity-60 ${focusRing}`;

/** Perto o bastante para ver as ruas e achar a porta. */
const DEVICE_ZOOM = 17;
const START_ZOOM = 15;

type LocationStatus = "idle" | "locating" | "on" | "failed";

const cameraAt = (position: DevicePosition): MapCamera => ({
  center: [position.longitude, position.latitude],
  zoom: DEVICE_ZOOM,
});

export function NewPlaceForm({
  userId,
  canUseLocation,
  initialName,
  initialDevice,
  fieldClass,
  onCreate,
  onChooseExisting,
  onCancel,
}: {
  userId: string;
  canUseLocation: boolean;
  initialName: string;
  initialDevice: DevicePosition | null;
  fieldClass: string;
  onCreate: (place: NewPlace) => void;
  onChooseExisting: (place: PlaceResult) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(cleanPlaceName(initialName));
  const [category, setCategory] = useState("");
  // Fica só na memória desta tela: nada guarda onde a pessoa estava.
  const [device, setDevice] = useState(initialDevice);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>(initialDevice ? "on" : "idle");
  const [target, setTarget] = useState<MapCamera | null>(null);
  // null enquanto a pessoa não marcou o ponto, nem pelo mapa, nem pelo GPS.
  const [view, setView] = useState<PickedView | null>(() =>
    initialDevice ? { latitude: initialDevice.latitude, longitude: initialDevice.longitude, zoom: DEVICE_ZOOM } : null,
  );
  const pickerRef = useRef<PlacePickerHandle>(null);
  // O mesmo ponto de `view`, para ler no instante do toque, sem esperar a tela redesenhar.
  const latestView = useRef(view);
  // Depois de "Voltar", o mapa abre de novo no ponto que a pessoa já tinha marcado.
  const start: MapCamera = view
    ? { center: [view.longitude, view.latitude], zoom: view.zoom }
    : { ...JUIZ_DE_FORA, zoom: START_ZOOM };
  const [errors, setErrors] = useState<NewPlaceErrors>({});
  const [similar, setSimilar] = useState<PlaceResult[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [checking, startChecking] = useTransition();
  const titleRef = useRef<HTMLHeadingElement>(null);

  // O trecho mudou: o foco vai para o título dele, e o leitor de tela lê onde a pessoa está.
  useEffect(() => titleRef.current?.focus(), [similar]);

  /** O ponto mudou: o aviso de que ele faltava não vale mais. */
  function mark(next: PickedView) {
    latestView.current = next;
    setView(next);
    setErrors((current) => ({ ...current, position: undefined }));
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
        setDevice(current);
        setTarget(cameraAt(current));
        mark({ latitude: current.latitude, longitude: current.longitude, zoom: DEVICE_ZOOM });
        setLocationStatus("on");
      },
      () => setLocationStatus("failed"),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  }

  function create(point: PickedView | null) {
    if (!point || !isNewPlaceCategory(category)) return;
    onCreate({
      name: cleanPlaceName(name),
      category,
      position: { latitude: point.latitude, longitude: point.longitude },
      device: verifiablePosition(device),
    });
  }

  function handleContinue() {
    if (checking) return;
    // Vale o ponto que está sob o pino agora, mesmo com o mapa ainda deslizando.
    pickerRef.current?.stop();
    const point = latestView.current;
    const found = validateNewPlace(name, category, point);
    setErrors(found);
    setFailed(false);
    if (!point || Object.keys(found).length > 0) return;

    startChecking(async () => {
      const result = await similarPlaces(cleanPlaceName(name), point, userId);
      // A sessão mudou em outra aba: recarregar apaga o que esta aba guarda de quem saiu.
      if (result.sessionChanged) {
        window.location.reload();
        return;
      }
      if (result.failed) {
        setFailed(true);
        return;
      }
      if (result.places.length === 0) create(point);
      else setSimilar(result.places);
    });
  }

  if (similar) {
    return (
      <section aria-labelledby="similar-title" className="mt-2 rounded-card border border-accent p-4">
        <h2 id="similar-title" ref={titleRef} tabIndex={-1} className="text-lg font-semibold">
          {text.similarTitle}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{text.similarText}</p>
        <ul aria-labelledby="similar-title" className="mt-3 flex flex-col gap-1">
          {similar.map((place) => (
            <li key={place.id}>
              <PlaceOption place={place} onChoose={onChooseExisting} distanceText={text.similarDistance} />
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => create(view)} className={secondaryButton}>
            {text.noneOfThese}
          </button>
          <button type="button" onClick={() => setSimilar(null)} className={secondaryButton}>
            {text.back}
          </button>
        </div>
      </section>
    );
  }

  return (
    // Fica dentro do formulário da visita: por isso é uma seção, e não outro <form>.
    <section aria-labelledby="new-place-title" className="mt-2 rounded-card border border-line p-4">
      <h2 id="new-place-title" ref={titleRef} tabIndex={-1} className="text-lg font-semibold">
        {text.title}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">{text.publicNote}</p>

      <label htmlFor="new-place-name" className="mt-4 block font-medium">
        {text.name}
      </label>
      <input
        id="new-place-name"
        type="text"
        value={name}
        maxLength={NEW_PLACE_NAME_MAX_LENGTH}
        autoComplete="off"
        onChange={(event) => {
          setName(event.target.value);
          setErrors((current) => ({ ...current, name: undefined }));
        }}
        onKeyDown={(event) => {
          // Enter aqui não envia a visita inteira.
          if (event.key === "Enter") event.preventDefault();
        }}
        aria-invalid={errors.name ? true : undefined}
        aria-describedby={errors.name ? "new-place-name-error" : undefined}
        className={fieldClass}
      />
      <FieldError id="new-place-name-error" error={errors.name} />

      <label htmlFor="new-place-category" className="mt-4 block font-medium">
        {text.category}
      </label>
      <select
        id="new-place-category"
        value={category}
        onChange={(event) => {
          setCategory(event.target.value);
          setErrors((current) => ({ ...current, category: undefined }));
        }}
        aria-invalid={errors.category ? true : undefined}
        aria-describedby={errors.category ? "new-place-category-error" : undefined}
        className={fieldClass}
      >
        <option value="">{text.categoryPlaceholder}</option>
        {(Object.keys(newPlaceCategoryGroups) as NewPlaceCategoryGroup[]).map((group) => (
          <optgroup key={group} label={text.categoryGroups[group]}>
            {newPlaceCategoryGroups[group].map((option) => (
              <option key={option} value={option}>
                {strings.categories[option]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <FieldError id="new-place-category-error" error={errors.category} />

      <p className="mt-4 font-medium">{text.position}</p>
      <p className="mt-1 text-sm text-ink-muted">{text.positionHint}</p>
      <PlacePicker
        ref={pickerRef}
        start={start}
        target={target}
        onMove={(next) => {
          mark(next);
          // Quem ajusta o pino não quer voltar para o GPS.
          setTarget(null);
        }}
      />
      <FieldError id="new-place-position-error" error={errors.position} />
      {canUseLocation ? (
        <div className="mt-2">
          <button
            type="button"
            onClick={requestLocation}
            aria-disabled={locationStatus === "locating"}
            className={secondaryButton}
          >
            {text.useLocation}
          </button>
          <p role="status" className="mt-1 text-sm text-ink-muted">
            {locationText(locationStatus)}
          </p>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={handleContinue} aria-disabled={checking} className={primaryButton}>
          {checking ? text.checking : text.continue}
        </button>
        <button type="button" onClick={onCancel} className={secondaryButton}>
          {text.cancel}
        </button>
      </div>
      <p role="status" className="mt-2 text-sm font-medium text-danger">
        {failed ? text.checkFailed : ""}
      </p>
    </section>
  );
}

function FieldError({ id, error }: { id: string; error?: NewPlaceError }) {
  if (!error) return null;
  return (
    // role="alert": o erro aparece longe do botão, e o leitor de tela precisa avisar.
    <p id={id} role="alert" className="mt-2 text-sm text-danger">
      {text.errors[error]}
    </p>
  );
}

function locationText(status: LocationStatus): string {
  if (status === "locating") return text.locating;
  if (status === "on") return text.locationOn;
  if (status === "failed") return text.locationFailed;
  return "";
}

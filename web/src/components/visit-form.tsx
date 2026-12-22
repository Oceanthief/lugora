"use client";

// Client Component: o formulário guarda o que a pessoa escolhe (estado) e
// reage a cada toque, o que só acontece no navegador. Quem grava é a Server
// Action, no servidor, e o banco confere tudo de novo.

import { io } from "next/cache";
import { use, useLayoutEffect, useRef, useState, useTransition, type FormEvent } from "react";

import { saveVisit, type SavedVisit } from "@/app/registrar/actions";
import { chipBase, softChipClass } from "@/components/chip-styles";
import { PhotoField, type PhotoDraft } from "@/components/photo-field";
import { PlaceSearch } from "@/components/place-search";
import { ReportPlaceProblem } from "@/components/report-place-problem";
import { SavedVisitPanel } from "@/components/saved-visit";
import { strings } from "@/content/pt-BR";
import { isSensitiveCategory } from "@/lib/categories";
import { formatRating, formatVisitDate, toISODate } from "@/lib/format";
import type { NewPlace } from "@/lib/new-place";
import { occasions, type Occasion } from "@/lib/occasions";
import type { PhotoHints } from "@/lib/photos";
import type { PlaceResult, Position } from "@/lib/places";
import {
  defaultVisibilityFor,
  RATING_OPTIONS,
  toggleOccasion,
  validateVisitDraft,
  VISIBILITY_OPTIONS,
  type Visibility,
  type VisitDraft,
  type VisitDraftError,
  type VisitDraftErrors,
} from "@/lib/visit-draft";

const text = strings.register;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const fieldClass = `mt-2 block min-h-12 w-full rounded-control border border-line bg-surface px-4 text-base text-ink aria-invalid:border-danger ${focusRing}`;

/** A nota escolhida acende em âmbar: é a sua avaliação. */
const ratingChipClass = `${chipBase} has-checked:bg-accent has-checked:text-on-accent`;

type VisitFormProps = {
  userId: string;
  canUseLocation: boolean;
  defaultVisibility: Visibility;
  maxOccasions: number;
  maxPhotos: number;
  maxUploadMb: number;
};

export function VisitForm(props: VisitFormProps) {
  // A data de hoje tem que ser a do aparelho, não a do dia em que o site foi
  // gerado. io() avisa o Next: na geração, ele mostra o aviso do <Suspense>
  // da página; no navegador, segue direto.
  use(io());
  const [today] = useState(() => toISODate(new Date()));
  const [saved, setSaved] = useState<{ visit: SavedVisit; photos: readonly PhotoDraft[] } | null>(null);
  const startFresh = useRef(false);

  // O Next mantém esta tela viva ao trocar de aba, então um rascunho não se
  // perde. Depois de um registro concluído, a próxima visita começa do zero.
  useLayoutEffect(
    () => () => {
      if (!startFresh.current) return;
      startFresh.current = false;
      setSaved(null);
    },
    [],
  );

  if (saved) {
    return (
      <SavedVisitPanel
        visit={saved.visit}
        photos={saved.photos}
        userId={props.userId}
        today={today}
        onAnother={() => {
          startFresh.current = false;
          setSaved(null);
        }}
      />
    );
  }

  return (
    <VisitFields
      {...props}
      today={today}
      onSaved={(visit, photos) => {
        startFresh.current = true;
        setSaved({ visit, photos });
      }}
    />
  );
}

/** Os campos ficam num componente à parte: ao salvar, ele sai da tela, e o próximo registro começa vazio. */
function VisitFields({
  userId,
  canUseLocation,
  defaultVisibility,
  maxOccasions,
  maxPhotos,
  maxUploadMb,
  today,
  onSaved,
}: VisitFormProps & { today: string; onSaved: (visit: SavedVisit, photos: readonly PhotoDraft[]) => void }) {
  const [place, setPlace] = useState<PlaceResult | null>(null);
  // O lugar que não existe na base: só é criado ao salvar, junto com a visita.
  const [newPlace, setNewPlace] = useState<NewPlace | null>(null);
  const [visitedOn, setVisitedOn] = useState(today);
  // A pessoa mexeu na data: a da foto vira só uma sugestão, sem trocar o que ela escolheu.
  const [dateTouched, setDateTouched] = useState(false);
  const [photos, setPhotos] = useState<readonly PhotoDraft[]>([]);
  // O que a primeira foto com metadados sugeriu. A posição só serve para a busca e não é guardada.
  const [photoDate, setPhotoDate] = useState<string | null>(null);
  const [photoPosition, setPhotoPosition] = useState<Position | null>(null);
  const hintsTaken = useRef(false);
  const [rating, setRating] = useState<number | null>(null);
  const [selected, setSelected] = useState<readonly Occasion[]>([]);
  // null enquanto a pessoa não escolhe: o banco aplica o padrão.
  const [visibility, setVisibility] = useState<Visibility | null>(null);
  const [errors, setErrors] = useState<VisitDraftErrors>({});
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();

  const isSensitive = newPlace ? isSensitiveCategory(newPlace.category) : Boolean(place?.isSensitive);
  const shownVisibility = visibility ?? defaultVisibilityFor({ isSensitive }, defaultVisibility);

  function applyPhotoHints(hints: PhotoHints) {
    // Vale a primeira foto com metadados; as outras não mudam o que já foi sugerido. Fica num ref porque
    // várias fotos escolhidas juntas chegam antes de a tela atualizar.
    if (hintsTaken.current) return;
    hintsTaken.current = true;
    if (hints.visitedOn) {
      setPhotoDate(hints.visitedOn);
      if (!dateTouched) setVisitedOn(hints.visitedOn);
    }
    // O GPS da foto segue o consentimento de localização, como o "Perto de você" (decisão de 17/12/2026).
    if (hints.position && canUseLocation) setPhotoPosition(hints.position);
  }

  function choosePlace(next: PlaceResult | null) {
    setPlace(next);
    setNewPlace(null);
    // Lugar sensível volta para o padrão, "só eu", mesmo que a pessoa tenha escolhido antes.
    if (next?.isSensitive) setVisibility(null);
  }

  function chooseNewPlace(next: NewPlace) {
    setPlace(null);
    setNewPlace(next);
    if (isSensitiveCategory(next.category)) setVisibility(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const draft: VisitDraft = { placeId: place?.id ?? "", newPlace, visitedOn, rating, occasions: selected, visibility };
    const found = validateVisitDraft(draft, today, maxOccasions);
    setErrors(found);
    setFailed(false);
    if (Object.keys(found).length > 0) return;

    startSaving(async () => {
      const result = await saveVisit(draft, userId);
      // A sessão mudou em outra aba: recarregar apaga o que esta aba guarda de quem saiu.
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      if (result.ok) {
        onSaved(result.visit, photos);
        return;
      }
      setErrors(result.errors);
      setFailed(Boolean(result.failed));
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6">
      <PhotoField
        photos={photos}
        onChange={setPhotos}
        onHints={applyPhotoHints}
        maxPhotos={maxPhotos}
        maxUploadMb={maxUploadMb}
        today={today}
        showGalleryOption={shownVisibility === "public"}
        fieldClass={fieldClass}
      />

      <div>
        <PlaceSearch
          userId={userId}
          canUseLocation={canUseLocation}
          photoPosition={photoPosition}
          selected={place}
          onSelect={choosePlace}
          newPlace={newPlace}
          onCreate={chooseNewPlace}
          fieldClass={fieldClass}
          invalid={Boolean(errors.placeId)}
          describedBy={errors.placeId ? "place-error" : undefined}
        />
        <FieldError id="place-error" error={errors.placeId} />
        {place ? (
          <ReportPlaceProblem
            key={place.id}
            place={place}
            userId={userId}
            // A categoria nova pode ser sensível, e aí a visita nasce "só eu" (D5).
            onCorrected={(category) =>
              choosePlace({ ...place, category, isSensitive: place.isSensitive || isSensitiveCategory(category) })
            }
          />
        ) : null}
      </div>

      <div>
        <label htmlFor="visited-on" className="font-medium">
          {text.date}
        </label>
        <input
          id="visited-on"
          type="date"
          max={today}
          value={visitedOn}
          onChange={(event) => {
            setDateTouched(true);
            setVisitedOn(event.target.value);
          }}
          aria-invalid={errors.visitedOn ? true : undefined}
          aria-describedby={errors.visitedOn ? "date-error" : photoDate === visitedOn ? "date-from-photo" : undefined}
          className={fieldClass}
        />
        <FieldError id="date-error" error={errors.visitedOn} />
        {photoDate === null ? null : photoDate === visitedOn ? (
          <p id="date-from-photo" className="mt-2 text-sm text-ink-muted">
            {text.photos.dateApplied}
          </p>
        ) : (
          <button
            type="button"
            onClick={() => setVisitedOn(photoDate)}
            className={`mt-2 min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
          >
            {text.photos.useDate(formatVisitDate(photoDate))}
          </button>
        )}
      </div>

      <fieldset aria-describedby={errors.rating ? "rating-error" : undefined}>
        <legend className="font-medium">{text.rating}</legend>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {RATING_OPTIONS.map((value) => (
            <label key={value} className={ratingChipClass}>
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                className="sr-only"
              />
              {formatRating(value)}
            </label>
          ))}
        </div>
        <FieldError id="rating-error" error={errors.rating} />
      </fieldset>

      <fieldset aria-describedby={errors.occasions ? "occasions-error" : undefined}>
        <legend className="font-medium">
          {text.occasions}{" "}
          <span className="font-normal text-ink-muted">({text.occasionsHint(maxOccasions)})</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {occasions.map((occasion) => {
            const checked = selected.includes(occasion);
            return (
              <label key={occasion} className={softChipClass}>
                <input
                  type="checkbox"
                  checked={checked}
                  // No limite, as outras ficam desligadas até desmarcar uma.
                  disabled={!checked && selected.length >= maxOccasions}
                  onChange={() => setSelected(toggleOccasion(selected, occasion, maxOccasions))}
                  className="sr-only"
                />
                {strings.occasions[occasion]}
              </label>
            );
          })}
        </div>
        <FieldError id="occasions-error" error={errors.occasions} />
      </fieldset>

      <fieldset aria-describedby="visibility-note">
        <legend className="font-medium">{text.visibility}</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {VISIBILITY_OPTIONS.map((option) => (
            <label key={option} className={softChipClass}>
              <input
                type="radio"
                name="visibility"
                value={option}
                checked={shownVisibility === option}
                onChange={() => setVisibility(option)}
                className="sr-only"
              />
              {text.visibilityOptions[option]}
            </label>
          ))}
        </div>
        <p id="visibility-note" className="mt-2 text-sm text-ink-muted">
          {isSensitive
            ? shownVisibility === "private"
              ? text.sensitiveDefault
              : text.sensitiveWarning
            : text.visibilityHint}
        </p>
      </fieldset>

      <button
        type="submit"
        aria-disabled={saving}
        className={`min-h-12 rounded-control bg-accent px-6 font-semibold text-on-accent aria-disabled:opacity-60 ${focusRing}`}
      >
        {saving ? text.saving : text.submit}
      </button>

      {/* Leitores de tela anunciam o que aparece aqui. */}
      <p role="status" className="text-sm font-medium text-danger">
        {failed ? text.saveFailed : ""}
      </p>
    </form>
  );
}

function FieldError({ id, error }: { id: string; error?: VisitDraftError }) {
  if (!error) return null;
  return (
    <p id={id} className="mt-2 text-sm text-danger">
      {text.errors[error]}
    </p>
  );
}

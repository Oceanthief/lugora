"use client";

// Client Component: a foto escolhida é lida e reduzida no navegador, antes de qualquer envio.

import { useRef, useState } from "react";

import { strings } from "@/content/pt-BR";
import { preparePhoto, type PreparePhotoError } from "@/lib/photo-browser";
import { ALT_TEXT_MAX_LENGTH, PHOTO_ACCEPTED_TYPES, type PhotoHints } from "@/lib/photos";

const text = strings.register.photos;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Uma foto escolhida, ainda no aparelho: só sobe depois que a visita é salva. */
export type PhotoDraft = {
  key: string;
  blob: Blob;
  /** Endereço local da foto reduzida, para a prévia. Não sai do aparelho. */
  previewUrl: string;
  altText: string;
  showInGallery: boolean;
};

type FieldError = { kind: PreparePhotoError | "tooMany" } | null;

export function PhotoField({
  photos,
  onChange,
  onHints,
  maxPhotos,
  maxUploadMb,
  today,
  showGalleryOption,
  fieldClass,
  hiddenLegend,
}: {
  photos: readonly PhotoDraft[];
  /** Recebe uma função, como o setState: a preparação é assíncrona, e a lista pode mudar no meio. */
  onChange: (update: (photos: readonly PhotoDraft[]) => readonly PhotoDraft[]) => void;
  /** As sugestões da foto: a data e, com o consentimento de localização, o lugar. Só no registro. */
  onHints?: (hints: PhotoHints) => void;
  maxPhotos: number;
  maxUploadMb: number;
  today: string;
  /** A galeria só recebe fotos de visitas públicas (seção 7.7). */
  showGalleryOption: boolean;
  fieldClass: string;
  /** Fora do registro (em "Completar depois"), a visita já existe: o título fica só para o leitor de
   * tela, e o aviso das sugestões sai. */
  hiddenLegend?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<FieldError>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const room = maxPhotos - photos.length;
    const chosen = Array.from(files).slice(0, Math.max(0, room));
    setError(files.length > room ? { kind: "tooMany" } : null);
    setPreparing(true);

    for (const file of chosen) {
      const result = await preparePhoto(file, today, maxUploadMb);
      if (!result.ok) {
        setError({ kind: result.error });
        continue;
      }
      const { blob, hints } = result.photo;
      const draft: PhotoDraft = {
        key: crypto.randomUUID(),
        blob,
        previewUrl: URL.createObjectURL(blob),
        altText: "",
        showInGallery: true,
      };
      onChange((list) => [...list, draft]);
      if (onHints && (hints.visitedOn || hints.position)) onHints(hints);
    }
    setPreparing(false);
  }

  function update(key: string, change: Partial<PhotoDraft>) {
    onChange((list) => list.map((photo) => (photo.key === key ? { ...photo, ...change } : photo)));
  }

  function remove(photo: PhotoDraft) {
    URL.revokeObjectURL(photo.previewUrl);
    onChange((list) => list.filter((item) => item.key !== photo.key));
  }

  const full = photos.length >= maxPhotos;

  return (
    <fieldset aria-describedby={hiddenLegend ? undefined : "photos-suggestion"}>
      {hiddenLegend ? (
        <legend className="sr-only">{hiddenLegend}</legend>
      ) : (
        <>
          <legend className="font-medium">
            {text.title} <span className="font-normal text-ink-muted">({text.hint(maxPhotos)})</span>
          </legend>
          <p id="photos-suggestion" className="mt-1 text-sm text-ink-muted">
            {text.suggestion}
          </p>
        </>
      )}

      {photos.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-3">
          {photos.map((photo, index) => {
            const position = index + 1;
            return (
              <li key={photo.key} className="flex items-start gap-3 rounded-card border border-line bg-surface p-3">
                {/* Prévia local (blob:), que o next/image não otimiza. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.previewUrl}
                  alt={text.photoLabel(position)}
                  className="size-20 shrink-0 rounded-card object-cover"
                />
                <div className="min-w-0 flex-1">
                  <label htmlFor={`alt-${photo.key}`} className="text-sm font-medium">
                    {text.altText(position)}{" "}
                    <span className="font-normal text-ink-muted">({text.altTextHint})</span>
                  </label>
                  <input
                    id={`alt-${photo.key}`}
                    type="text"
                    value={photo.altText}
                    maxLength={ALT_TEXT_MAX_LENGTH}
                    onChange={(event) => update(photo.key, { altText: event.target.value })}
                    onKeyDown={(event) => {
                      // Enter aqui não envia o formulário inteiro.
                      if (event.key === "Enter") event.preventDefault();
                    }}
                    className={fieldClass}
                  />
                  {showGalleryOption ? (
                    <label className="mt-2 flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={photo.showInGallery}
                        onChange={(event) => update(photo.key, { showInGallery: event.target.checked })}
                        className={`size-5 accent-accent ${focusRing}`}
                      />
                      {text.showInGallery}
                    </label>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => remove(photo)}
                  aria-label={text.remove(position)}
                  className={`min-h-11 shrink-0 rounded-control px-2 text-sm font-semibold text-ink-muted underline ${focusRing}`}
                >
                  {text.removeShort}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {full ? null : (
        <>
          <button
            type="button"
            onClick={() => {
              if (!preparing) inputRef.current?.click();
            }}
            aria-disabled={preparing}
            className={`mt-3 min-h-11 rounded-control border border-line px-4 text-sm font-semibold aria-disabled:opacity-60 ${focusRing}`}
          >
            {photos.length === 0 ? text.add : text.addMore}
          </button>
          {/* Escondido: o botão acima abre a escolha de fotos, com o rótulo certo para o leitor de tela. */}
          <input
            ref={inputRef}
            type="file"
            accept={PHOTO_ACCEPTED_TYPES.join(",")}
            multiple
            hidden
            aria-hidden="true"
            tabIndex={-1}
            data-testid="photo-input"
            onChange={(event) => {
              const { files } = event.target;
              void handleFiles(files).finally(() => {
                // Limpa para a mesma foto poder ser escolhida de novo.
                event.target.value = "";
              });
            }}
          />
        </>
      )}

      {/* Leitores de tela anunciam a preparação e os erros. */}
      <p role="status" className={`mt-2 text-sm ${error ? "font-medium text-danger" : "text-ink-muted"}`}>
        {preparing ? text.preparing : error ? errorText(error.kind, maxPhotos, maxUploadMb) : ""}
      </p>

      {photos.length > 0 ? (
        <p className="mt-1 text-sm text-ink-muted">
          {text.privacyNote} {showGalleryOption ? text.galleryNote : null}
        </p>
      ) : null}
    </fieldset>
  );
}

function errorText(kind: PreparePhotoError | "tooMany", maxPhotos: number, maxUploadMb: number): string {
  if (kind === "tooMany") return text.errors.tooMany(maxPhotos);
  if (kind === "photoTooBig") return text.errors.photoTooBig(maxUploadMb);
  return text.errors[kind];
}

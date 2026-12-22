"use client";

// Client Component: a foto é escolhida e reduzida no navegador e sobe para a visita mais recente do lugar.

import { useState } from "react";

import { PhotoField, type PhotoDraft } from "@/components/photo-field";
import { PhotoUploads } from "@/components/photo-uploads";
import { strings } from "@/content/pt-BR";
import type { PlaceToComplete } from "@/lib/complete-later";
import { formatVisitDate, toISODate } from "@/lib/format";

const text = strings.completeLater;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
// O mesmo campo do registro; o texto de 16 px evita o zoom do iPhone ao tocar.
const fieldClass = `mt-2 block min-h-12 w-full rounded-control border border-line bg-surface px-4 text-base text-ink ${focusRing}`;

export function CompletePlace({
  place,
  userId,
  maxPhotos,
  maxUploadMb,
}: {
  place: PlaceToComplete;
  userId: string;
  maxPhotos: number;
  maxUploadMb: number;
}) {
  const [today] = useState(() => toISODate(new Date()));
  const [drafts, setDrafts] = useState<readonly PhotoDraft[]>([]);
  const [sending, setSending] = useState(false);

  return (
    <li className="rounded-card border border-line bg-surface p-4">
      <h3 className="font-semibold break-words">
        {place.name}
      </h3>
      <p className="text-sm text-ink-muted">{text.lastVisit(formatVisitDate(place.lastVisitedOn))}</p>

      {sending ? (
        <>
          <PhotoUploads visitId={place.visit.id} userId={userId} drafts={drafts} />
          <p className="mt-2 text-sm text-ink-muted">{text.reloadNote}</p>
        </>
      ) : (
        <>
          <PhotoField
            photos={drafts}
            onChange={(update) => setDrafts(update)}
            maxPhotos={maxPhotos}
            maxUploadMb={maxUploadMb}
            today={today}
            // A galeria só recebe fotos de visitas públicas (seção 7.7).
            showGalleryOption={place.visit.visibility === "public"}
            fieldClass={fieldClass}
            hiddenLegend={text.photosLegend(place.name)}
          />
          {drafts.length > 0 ? (
            <button
              type="button"
              onClick={() => setSending(true)}
              className={`mt-3 flex min-h-12 w-full items-center justify-center rounded-control bg-accent px-6 font-semibold text-on-accent ${focusRing}`}
            >
              {text.send(drafts.length)}
            </button>
          ) : null}
        </>
      )}
    </li>
  );
}

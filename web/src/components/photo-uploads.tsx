"use client";

// Client Component: as fotos sobem do navegador depois que a visita é salva, uma por vez, e a tela
// mostra o andamento de cada uma.

import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";

import { removePhoto } from "@/app/registrar/actions";
import type { PhotoDraft } from "@/components/photo-field";
import { strings } from "@/content/pt-BR";
import { uploadPhoto } from "@/lib/photo-browser";
import type { PhotoUploadError, StoredPhoto } from "@/lib/photos";

const text = strings.register.saved.photos;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const smallButton = `min-h-11 rounded-control border border-line px-3 text-sm font-semibold aria-disabled:opacity-60 ${focusRing}`;

type Item = {
  draft: PhotoDraft;
  status: "waiting" | "sending" | "sent" | "failed" | "removing";
  photo?: StoredPhoto;
  error?: PhotoUploadError;
};

export function PhotoUploads({
  visitId,
  userId,
  drafts,
}: {
  visitId: string;
  userId: string;
  drafts: readonly PhotoDraft[];
}) {
  const [items, setItems] = useState<Item[]>(() => drafts.map((draft) => ({ draft, status: "waiting" })));
  const [removeFailed, setRemoveFailed] = useState(false);
  const [removing, startRemoving] = useTransition();
  // Cada foto sobe uma vez só, mesmo que o efeito rode de novo (no desenvolvimento, ele roda duas vezes).
  const started = useRef(new Set<string>());

  function patch(key: string, change: Partial<Item>) {
    setItems((list) => list.map((item) => (item.draft.key === key ? { ...item, ...change } : item)));
  }

  async function send(draft: PhotoDraft) {
    patch(draft.key, { status: "sending", error: undefined });
    const result = await uploadPhoto({
      visitId,
      blob: draft.blob,
      altText: draft.altText,
      showInGallery: draft.showInGallery,
      userId,
    });
    // A sessão mudou em outra aba: recarregar apaga o que esta aba guarda de quem saiu.
    if (!result.ok && result.sessionChanged) {
      window.location.reload();
      return;
    }
    if (result.ok) {
      patch(draft.key, { status: "sent", photo: result.photo });
      // A miniatura salva toma o lugar da prévia local, que sai da memória.
      URL.revokeObjectURL(draft.previewUrl);
    } else {
      patch(draft.key, { status: "failed", error: result.error });
    }
  }

  // Uma por vez, na ordem escolhida: a ordem das fotos na visita é a ordem de chegada. O envio segue
  // mesmo se a pessoa sair desta tela.
  const startUploads = useEffectEvent(() => {
    const pending = drafts.filter((draft) => !started.current.has(draft.key));
    for (const draft of pending) started.current.add(draft.key);
    void (async () => {
      for (const draft of pending) await send(draft);
    })();
  });

  // Só ao abrir a tela: as fotos são as da visita que acabou de ser salva.
  useEffect(() => startUploads(), []);

  function remove(item: Item) {
    const photoId = item.photo?.id;
    if (removing) return;
    setRemoveFailed(false);
    // A que não subiu só sai da lista.
    if (!photoId) {
      URL.revokeObjectURL(item.draft.previewUrl);
      setItems((list) => list.filter((other) => other.draft.key !== item.draft.key));
      return;
    }
    patch(item.draft.key, { status: "removing" });
    startRemoving(async () => {
      const result = await removePhoto(photoId, userId);
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      if (result.ok) {
        setItems((list) => list.filter((other) => other.draft.key !== item.draft.key));
        return;
      }
      patch(item.draft.key, { status: "sent" });
      setRemoveFailed(true);
    });
  }

  if (items.length === 0) return null;

  const sendingIndex = items.findIndex((item) => item.status === "sending");
  const allSent = items.every((item) => item.status === "sent");
  const summary =
    sendingIndex >= 0 ? text.sending(sendingIndex + 1, items.length) : allSent ? text.allSent(items.length) : "";

  return (
    <div className="mt-4">
      <h3 className="font-semibold">{text.title}</h3>
      <p role="status" className="mt-1 text-sm text-ink-muted">
        {summary}
      </p>
      <ul className="mt-2 flex flex-col gap-2">
        {items.map((item, index) => {
          const position = index + 1;
          return (
            <li key={item.draft.key} className="flex items-center gap-3">
              {/* Prévia local (blob:) ou link temporário da pasta privada: o next/image não otimiza nenhum dos dois. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.photo?.thumbnailUrl ?? item.draft.previewUrl}
                alt={item.photo?.altText ?? (item.draft.altText.trim() || text.photoAlt(position))}
                className="size-16 shrink-0 rounded-card object-cover"
              />
              <div className="min-w-0 flex-1 text-sm">
                {item.status === "failed" ? (
                  <p className="font-medium text-danger">{text.errors[item.error ?? "failed"]}</p>
                ) : (
                  <p className="text-ink-muted">{statusText(item.status)}</p>
                )}
                <div className="mt-1 flex flex-wrap gap-2">
                  {item.status === "failed" && item.error !== "tooManyPhotos" && item.error !== "visitNotFound" ? (
                    <button type="button" onClick={() => void send(item.draft)} className={smallButton}>
                      {text.retry}
                    </button>
                  ) : null}
                  {item.status === "sent" || item.status === "failed" || item.status === "removing" ? (
                    <button
                      type="button"
                      onClick={() => remove(item)}
                      aria-disabled={item.status === "removing"}
                      aria-label={text.remove(position)}
                      className={smallButton}
                    >
                      {text.removeShort}
                    </button>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {removeFailed ? (
        <p role="alert" className="mt-2 text-sm font-medium text-danger">
          {text.removeFailed}
        </p>
      ) : null}
    </div>
  );
}

function statusText(status: Item["status"]): string {
  if (status === "waiting") return text.waiting;
  if (status === "sending") return text.sendingOne;
  if (status === "removing") return text.removing;
  return text.sent;
}

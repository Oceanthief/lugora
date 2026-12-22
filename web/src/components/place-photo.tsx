"use client";

// Client Component: a foto do cartão do mapa só é pedida quando o cartão abre, e tirá-la pede confirmação.

import { useEffect, useState, useTransition } from "react";

import { getPlacePhoto } from "@/app/mapa/actions";
import { removePhoto } from "@/app/registrar/actions";
import { Confirmable } from "@/components/saved-visit";
import { strings } from "@/content/pt-BR";
import type { StoredPhoto } from "@/lib/photos";

const text = strings.map.photo;

type State = { status: "loading" } | { status: "none" } | { status: "failed" } | { status: "photo"; photo: StoredPhoto };

/** Troque a chave (`key`) junto com o lugar: cada lugar começa do zero. */
export function PlacePhoto({ placeId, placeName, userId }: { placeId: string; placeName: string; userId: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  // Cada pedido ganha um número: a resposta de um pedido antigo não sobrescreve a do mais novo.
  const [request, setRequest] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [removeFailed, setRemoveFailed] = useState(false);
  const [removing, startRemoving] = useTransition();

  useEffect(() => {
    let current = true;
    void getPlacePhoto(placeId, userId).then((result) => {
      if (!current) return;
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      if (!result.ok) setState({ status: "failed" });
      else setState(result.photo ? { status: "photo", photo: result.photo } : { status: "none" });
    });
    return () => {
      current = false;
    };
  }, [placeId, userId, request]);

  if (state.status === "none") return null;
  if (state.status !== "photo") {
    return (
      <p role="status" className="mt-3 border-t border-line pt-3 text-sm text-ink-muted">
        {state.status === "loading" ? text.loading : text.failed}
      </p>
    );
  }

  const { photo } = state;

  function remove() {
    if (removing) return;
    setRemoveFailed(false);
    startRemoving(async () => {
      const result = await removePhoto(photo.id, userId);
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      setConfirming(false);
      if (!result.ok) {
        setRemoveFailed(true);
        return;
      }
      // Se o lugar tiver outra foto, ela aparece no lugar desta.
      setState({ status: "loading" });
      setRequest((value) => value + 1);
    });
  }

  return (
    <div className="mt-3 border-t border-line pt-3">
      <div className="flex items-start gap-3">
        {/* Link temporário da pasta privada, que o next/image não otimiza. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.thumbnailUrl}
          alt={photo.altText ?? text.alt(placeName)}
          className="size-20 shrink-0 rounded-card object-cover"
        />
        <div className="min-w-0 flex-1">
          {photo.altText ? <p className="text-sm break-words text-ink-muted">{photo.altText}</p> : null}
          <Confirmable
            label={text.remove}
            warning={text.removeWarning}
            confirm={text.removeConfirm}
            open={confirming}
            pending={removing}
            onOpen={() => setConfirming(true)}
            onCancel={() => setConfirming(false)}
            onConfirm={remove}
          />
        </div>
      </div>
      {removeFailed ? (
        <p role="alert" className="mt-2 text-sm font-medium text-danger">
          {text.removeFailed}
        </p>
      ) : null}
    </div>
  );
}

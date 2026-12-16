"use client";

// Client Component: o botão mostra "Tirando…" enquanto espera o servidor.

import { useState, useTransition } from "react";

import { removeFromWantToGo } from "@/app/quero-ir/actions";
import { strings } from "@/content/pt-BR";

const text = strings.wantToGo;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** "Tirar da lista". Sem confirmação: é fácil salvar o lugar de novo. */
export function RemoveFromListButton({
  itemId,
  placeName,
  userId,
}: {
  itemId: string;
  placeName: string;
  userId: string;
}) {
  const [removing, startRemoving] = useTransition();
  const [failed, setFailed] = useState(false);

  function remove() {
    if (removing) return;
    setFailed(false);
    startRemoving(async () => {
      const result = await removeFromWantToGo(itemId, userId);
      // A sessão mudou em outra aba: recarregar apaga o que esta aba guarda de quem saiu.
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      if (!result.ok) setFailed(true);
    });
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={remove}
        aria-disabled={removing}
        className={`min-h-11 rounded-control border border-line px-4 text-sm font-semibold aria-disabled:opacity-60 ${focusRing}`}
      >
        {removing ? text.removing : text.remove}
        {/* Numa lista com vários botões iguais, o leitor de tela precisa saber de qual lugar. */}
        <span className="sr-only">{text.removeTarget(placeName)}</span>
      </button>
      <p role="status" className="mt-1 text-sm text-danger">
        {failed ? text.removeFailed : ""}
      </p>
    </div>
  );
}

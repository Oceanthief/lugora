"use client";

// Client Component: o formulário guarda o lugar escolhido e o link colado
// (estado) e reage a cada toque. Quem grava é a Server Action, no servidor, e
// o banco confere tudo de novo.

import { useState, useTransition, type FormEvent } from "react";

import { addToWantToGo, type WantToGoError } from "@/app/quero-ir/actions";
import { PlaceSearch } from "@/components/place-search";
import { strings } from "@/content/pt-BR";
import type { PlaceResult } from "@/lib/places";
import { parseSourceUrl } from "@/lib/source-url";

const text = strings.wantToGo;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const fieldClass = `mt-2 block min-h-12 w-full rounded-control border border-line bg-surface px-4 text-base text-ink aria-invalid:border-danger ${focusRing}`;

export function WantToGoForm({ userId, canUseLocation }: { userId: string; canUseLocation: boolean }) {
  const [place, setPlace] = useState<PlaceResult | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [error, setError] = useState<WantToGoError | null>(null);
  const [failed, setFailed] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setFailed(false);
    setAdded(null);
    // A tela confere antes, para a pessoa corrigir na hora; o servidor confere de novo.
    const found = !place ? "placeRequired" : !parseSourceUrl(sourceUrl).ok ? "sourceUrl" : null;
    setError(found);
    if (!place || found) return;

    startSaving(async () => {
      const result = await addToWantToGo(place.id, sourceUrl, userId);
      // A sessão mudou em outra aba: recarregar apaga o que esta aba guarda de quem saiu.
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      if (result.ok) {
        setAdded(place.name);
        setPlace(null);
        setSourceUrl("");
        return;
      }
      setError(result.error ?? null);
      setFailed(Boolean(result.failed));
    });
  }

  const placeError = error === "placeRequired" || error === "alreadyListed" ? error : null;

  return (
    <form noValidate onSubmit={handleSubmit} aria-labelledby="add-title" className="mt-6 flex flex-col gap-5">
      <h2 id="add-title" className="text-lg font-semibold">
        {text.addTitle}
      </h2>

      <div>
        <PlaceSearch
          userId={userId}
          canUseLocation={canUseLocation}
          selected={place}
          onSelect={(next) => {
            setPlace(next);
            if (error === "placeRequired" || error === "alreadyListed") setError(null);
          }}
          fieldClass={fieldClass}
          invalid={placeError !== null}
          describedBy={placeError ? "place-error" : undefined}
        />
        {placeError ? (
          <p id="place-error" className="mt-2 text-sm text-danger">
            {text.errors[placeError]}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="source-url" className="font-medium">
          {text.sourceUrl} <span className="font-normal text-ink-muted">({text.optional})</span>
        </label>
        <input
          id="source-url"
          type="url"
          inputMode="url"
          autoComplete="off"
          value={sourceUrl}
          onChange={(event) => {
            setSourceUrl(event.target.value);
            if (error === "sourceUrl") setError(null);
          }}
          placeholder="https://"
          aria-invalid={error === "sourceUrl" ? true : undefined}
          aria-describedby="source-url-note"
          className={fieldClass}
        />
        {/* O erro ocupa o lugar da dica: os dois dizem quais sites valem. */}
        <p id="source-url-note" className={`mt-2 text-sm ${error === "sourceUrl" ? "text-danger" : "text-ink-muted"}`}>
          {error === "sourceUrl" ? text.errors.sourceUrl : text.sourceUrlHint}
        </p>
      </div>

      <button
        type="submit"
        aria-disabled={saving}
        className={`min-h-12 rounded-control bg-accent px-6 font-semibold text-on-accent aria-disabled:opacity-60 ${focusRing}`}
      >
        {saving ? text.saving : text.submit}
      </button>

      {/* Leitores de tela anunciam o que aparece aqui. */}
      <p role="status" className={`text-sm font-medium ${failed ? "text-danger" : "text-ink"}`}>
        {failed ? text.saveFailed : added ? text.added(added) : ""}
      </p>
    </form>
  );
}

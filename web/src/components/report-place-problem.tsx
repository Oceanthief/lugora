"use client";

// Client Component: abre as opções e mostra a resposta na hora, no navegador.
// Quem grava é a Server Action, no servidor, e o banco confere tudo de novo.

import { useId, useRef, useState, useTransition } from "react";

import { flagPlace } from "@/app/registrar/actions";
import { CategoryOptions } from "@/components/category-options";
import { softChipClass } from "@/components/chip-styles";
import { strings } from "@/content/pt-BR";
import { isNewPlaceCategory, type PlaceCategory } from "@/lib/categories";
import { categoryLabel } from "@/lib/category-label";
import { placeFlagKinds, validatePlaceFlag, type PlaceFlagKind } from "@/lib/place-flags";

const text = strings.placeFlags;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * "Informar problema" (D2 e D3). Uma seção, e não um <form>: em Registrar, ela
 * fica dentro do formulário da visita.
 */
export function ReportPlaceProblem({
  place,
  userId,
  isClosed = false,
  flagged = [],
  onCorrected,
}: {
  place: { id: string; name: string; category: string | null };
  userId: string;
  /** O lugar já fechou: não há mais o que avisar. */
  isClosed?: boolean;
  /** O que a própria pessoa já avisou sobre este lugar. */
  flagged?: readonly PlaceFlagKind[];
  /** A categoria mudou com este aviso. */
  onCorrected?: (category: PlaceCategory) => void;
}) {
  const id = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<PlaceFlagKind | null>(null);
  const [category, setCategory] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [justClosed, setJustClosed] = useState(false);
  const [sending, startSending] = useTransition();

  function close() {
    setOpen(false);
    setKind(null);
    setCategory("");
    setError(null);
    // O botão de enviar sai da tela: o foco volta para quem abriu as opções.
    toggleRef.current?.focus();
  }

  function send() {
    if (sending) return;
    const found = validatePlaceFlag(kind, category);
    setError(found ? text.errors[found] : null);
    if (found || !kind) return;

    startSending(async () => {
      const result = await flagPlace(place.id, kind, category || null, userId);
      // A sessão mudou em outra aba: recarregar apaga o que esta aba guarda de quem saiu.
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      if (!result.ok) {
        if (result.error === "notEnoughVisits") setError(text.notEnoughVisits(result.minVisits));
        else setError(result.error ? text.errors[result.error] : text.sendFailed);
        return;
      }

      close();
      if (result.outcome === "closed") {
        setJustClosed(true);
        setSent(text.closed);
      } else if (result.outcome === "corrected" && isNewPlaceCategory(category)) {
        setSent(text.corrected(strings.categories[category]));
        onCorrected?.(category);
      } else {
        setSent(text.received[kind]);
      }
    });
  }

  return (
    <div className="mt-2">
      {isClosed || justClosed ? null : (
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls={open ? `${id}-options` : undefined}
          onClick={() => {
            setSent(null);
            if (open) close();
            else setOpen(true);
          }}
          className={`min-h-11 rounded-control text-sm font-semibold text-ink-muted underline ${focusRing}`}
        >
          {text.open}
          {/* Numa lista com vários botões iguais, o leitor de tela precisa saber de qual lugar. */}
          <span className="sr-only">{text.target(place.name)}</span>
        </button>
      )}

      {open ? (
        <div id={`${id}-options`} className="mt-1 rounded-card border border-line p-4">
          <fieldset
            aria-describedby={`${id}-note`}
            onKeyDown={(event) => {
              // Enter numa opção não pode enviar o formulário da visita.
              if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
            }}
          >
            <legend className="font-medium">{text.question}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {placeFlagKinds.map((option) => (
                <label key={option} className={softChipClass}>
                  <input
                    type="radio"
                    name={`${id}-kind`}
                    value={option}
                    checked={kind === option}
                    onChange={() => {
                      setKind(option);
                      setError(null);
                    }}
                    className="sr-only"
                  />
                  {text.kinds[option]}
                </label>
              ))}
            </div>
          </fieldset>

          {kind === "wrong_category" ? (
            <div className="mt-4">
              <label htmlFor={`${id}-category`} className="font-medium">
                {text.rightCategory}
              </label>
              <p className="mt-1 text-sm text-ink-muted">{text.currentCategory(categoryLabel(place.category))}</p>
              <select
                id={`${id}-category`}
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setError(null);
                }}
                className={`mt-2 block min-h-12 w-full rounded-control border border-line bg-surface px-4 text-base text-ink ${focusRing}`}
              >
                <CategoryOptions />
              </select>
            </div>
          ) : null}

          <p id={`${id}-note`} className="mt-4 text-sm text-ink-muted">
            {text.privateNote}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={send}
              aria-disabled={sending}
              className={`min-h-11 rounded-control bg-accent px-5 text-sm font-semibold text-on-accent aria-disabled:opacity-60 ${focusRing}`}
            >
              {sending ? text.sending : text.send}
            </button>
            <button
              type="button"
              onClick={close}
              className={`min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
            >
              {text.cancel}
            </button>
          </div>
          {error ? (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Leitores de tela anunciam o que aparece aqui. */}
      <p role="status" className="text-sm font-medium text-ink">
        {sent ?? ""}
      </p>
      {flagged.length > 0 && !sent && !isClosed ? (
        <p className="text-sm text-ink-muted">{text.alreadySent(flagged.map((item) => text.kinds[item]))}</p>
      ) : null}
    </div>
  );
}

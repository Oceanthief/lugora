"use client";

// Client Component: excluir a conta pede o @ digitado e, no fim, recarrega tudo numa tela nova.

import { useRef, useState, useTransition } from "react";

import { deleteAccount } from "@/app/configuracoes/actions";
import { strings } from "@/content/pt-BR";

const text = strings.settings;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const dangerButton = `min-h-11 rounded-control border-2 border-danger px-4 text-sm font-semibold text-danger aria-disabled:opacity-60 ${focusRing}`;
const secondaryButton = `min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`;

export function DeleteAccount({ userId, username }: { userId: string; username: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<"mismatch" | "failed" | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function confirm() {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteAccount(typed, userId);
      if (result.ok) {
        // Abrir a página nova do zero, e não pelo Next, apaga da memória tudo o que era desta conta
        // (as telas escondidas continuam vivas), como faz o botão "Sair".
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/conta-excluida");
        return;
      }
      if ("sessionChanged" in result && result.sessionChanged) {
        window.location.reload();
        return;
      }
      setError("error" in result ? "mismatch" : "failed");
      inputRef.current?.focus();
    });
  }

  return (
    <section aria-labelledby="settings-delete" className="rounded-card border border-danger p-4">
      <h2 id="settings-delete" className="font-semibold">
        {text.deleteTitle}
      </h2>
      <p className="mt-1 text-sm">{text.deleteText}</p>

      {open ? (
        <form
          className="mt-3"
          onSubmit={(event) => {
            event.preventDefault();
            confirm();
          }}
        >
          <label htmlFor="delete-confirmation" className="text-sm font-medium">
            {text.deleteConfirmLabel(username)}
          </label>
          <input
            ref={inputRef}
            id="delete-confirmation"
            type="text"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={error === "mismatch" ? true : undefined}
            aria-describedby={error ? "delete-error" : undefined}
            className={`mt-2 block min-h-12 w-full rounded-control border border-line bg-surface px-4 text-base text-ink aria-invalid:border-danger ${focusRing}`}
          />
          {error ? (
            <p id="delete-error" role="alert" className="mt-2 text-sm font-medium text-danger">
              {error === "mismatch" ? text.deleteMismatch : text.deleteFailed}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="submit" aria-disabled={pending} className={dangerButton}>
              {pending ? text.deleting : text.deleteConfirm}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setTyped("");
                setError(null);
              }}
              className={secondaryButton}
            >
              {text.cancel}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            // O campo aparece no próximo quadro; o foco vai para ele.
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          className={`mt-3 ${dangerButton}`}
        >
          {text.deleteAction}
        </button>
      )}
    </section>
  );
}

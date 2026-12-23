"use client";

// Client Component: a escolha dos favoritos acontece na tela, e só o "Salvar" fala com o servidor.

import { useState, useTransition } from "react";

import { saveFavorites } from "@/app/perfil/favoritos/actions";
import { CategoryIcon } from "@/components/category-icon";
import { RatingPill } from "@/components/rating-pill";
import { strings } from "@/content/pt-BR";
import { categoryLabel } from "@/lib/category-label";
import { toggleFavorite } from "@/lib/profile-visual";

const text = strings.favorites;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export type PickablePlace = {
  id: string;
  name: string;
  category: string | null;
  cityName: string;
  rating: number;
};

/**
 * Escolher os favoritos entre os lugares visitados. Cada lugar é um botão que liga e desliga
 * (aria-pressed); a ordem da escolha é a ordem no perfil, mostrada no número ao lado.
 */
export function FavoritesPicker({
  userId,
  places,
  initial,
  max,
}: {
  userId: string;
  places: readonly PickablePlace[];
  initial: readonly string[];
  max: number;
}) {
  const [selected, setSelected] = useState<string[]>([...initial]);
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");
  const [pending, startTransition] = useTransition();
  const full = selected.length >= max;

  function save() {
    if (pending) return;
    setStatus("idle");
    startTransition(async () => {
      const result = await saveFavorites(selected, userId);
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      setStatus(result.ok ? "saved" : "failed");
    });
  }

  return (
    <div className="mt-4">
      <p role="status" className="text-sm font-medium">
        {text.selected(selected.length, max)}
        {full ? ` ${text.full(max)}` : ""}
      </p>
      <ul aria-label={text.listLabel} className="mt-3 flex flex-col gap-2">
        {places.map((place) => {
          const index = selected.indexOf(place.id);
          const chosen = index >= 0;
          return (
            <li key={place.id}>
              <button
                type="button"
                aria-pressed={chosen}
                aria-disabled={!chosen && full ? true : undefined}
                onClick={() => {
                  setStatus("idle");
                  setSelected((current) => toggleFavorite(current, place.id, max));
                }}
                className={`flex min-h-16 w-full items-center gap-3 rounded-card p-3 text-left ${focusRing} ${
                  chosen ? "bg-glow text-on-glow" : "bg-surface"
                } ${!chosen && full ? "opacity-60" : ""}`}
              >
                <CategoryIcon category={place.category} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{place.name}</span>
                  <span className="block text-sm text-ink-muted">{strings.placeIn(categoryLabel(place.category), place.cityName)}</span>
                </span>
                <RatingPill rating={place.rating} />
                {chosen ? (
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-on-accent">
                    <span aria-hidden="true">{index + 1}</span>
                    <span className="sr-only">{text.position(index + 1)}</span>
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={save}
        aria-disabled={pending}
        className={`mt-4 flex min-h-12 w-full items-center justify-center rounded-control bg-accent px-4 font-semibold text-on-accent shadow-glow aria-disabled:opacity-60 ${focusRing}`}
      >
        {pending ? text.saving : text.save}
      </button>
      <p role="status" className={`mt-2 text-sm ${status === "failed" ? "font-medium text-danger" : "text-ink-muted"}`}>
        {status === "saved" ? text.saved : status === "failed" ? text.failed : ""}
      </p>
    </div>
  );
}

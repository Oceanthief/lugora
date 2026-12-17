"use client";

// Client Component: a busca muda enquanto a pessoa digita, e a cidade marcada
// entra na lista na hora, antes de o servidor responder.

import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";

import {
  markCity,
  searchWorldCities,
  setCityYear,
  unmarkCity,
  type MarkedCityResult,
} from "@/app/perfil/ja-estive/actions";
import { strings } from "@/content/pt-BR";
import {
  applyChange,
  cityPlace,
  yearOptions,
  type MarkedCityChange,
  type MarkedCityItem,
  type WorldCity,
} from "@/lib/marked-cities";
import { useCitySearch, type CitySearchStatus } from "@/lib/use-city-search";

const text = strings.markedCities;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Marcar as cidades em que a pessoa já esteve. No fim do cadastro (`signup`) é
 * só buscar e tocar, com o botão de seguir em frente. No perfil (`profile`),
 * cada cidade ganha também o ano, que é opcional.
 */
export function MarkedCities({
  userId,
  cities,
  mode,
  currentYear,
}: {
  userId: string;
  cities: readonly MarkedCityItem[];
  mode: "signup" | "profile";
  currentYear: number;
}) {
  const [saving, startSaving] = useTransition();
  const [shown, change] = useOptimistic(cities, applyChange);
  const [message, setMessage] = useState({ text: "", failed: false });
  const searchField = useRef<HTMLInputElement>(null);
  const listTitle = useRef<HTMLHeadingElement>(null);

  const search = useCitySearch<WorldCity>(async (query) => {
    const result = await searchWorldCities(query, userId);
    // A sessão mudou em outra aba: recarregar apaga o que esta aba guarda de quem saiu.
    if (result.sessionChanged) window.location.reload();
    return result;
  });

  const markedIds = new Set(shown.map((city) => city.id));

  function save(next: MarkedCityChange, send: () => Promise<MarkedCityResult>, done: string) {
    setMessage({ text: "", failed: false });
    startSaving(async () => {
      change(next);
      // Sem internet, o pedido nem chega ao servidor. A lista volta sozinha ao que está salvo.
      const result = await send().catch((): MarkedCityResult => ({ ok: false, failed: true }));
      if (!result.ok && result.sessionChanged) {
        window.location.reload();
        return;
      }
      setMessage(result.ok ? { text: done, failed: false } : { text: text.failed, failed: true });
    });
  }

  function mark(city: WorldCity) {
    search.clear();
    // Pronto para a próxima: no celular, o teclado continua aberto.
    searchField.current?.focus();
    save({ type: "mark", city }, () => markCity(city.id, userId), text.marked(city.name));
  }

  function unmark(city: MarkedCityItem) {
    // O botão tocado some com a linha: o foco vai para o título da lista, não para o começo da página.
    listTitle.current?.focus();
    save({ type: "unmark", cityId: city.id }, () => unmarkCity(city.id, userId), text.removed(city.name));
  }

  function changeYear(city: MarkedCityItem, year: number | null) {
    save({ type: "year", cityId: city.id, year }, () => setCityYear(city.id, year, userId), text.yearSaved(city.name));
  }

  return (
    <div className="mt-6">
      <label htmlFor="world-city" className="font-medium">
        {text.search}
      </label>
      <input
        ref={searchField}
        id="world-city"
        type="text"
        value={search.query}
        onChange={(event) => {
          setMessage({ text: "", failed: false });
          search.change(event.target.value);
        }}
        autoComplete="off"
        placeholder={text.searchPlaceholder}
        className={`mt-2 block min-h-12 w-full rounded-control border border-line bg-surface px-4 text-base text-ink ${focusRing}`}
      />

      {search.cities.length > 0 ? (
        <ul aria-label={text.results} className="mt-2 flex flex-col gap-1">
          {search.cities.map((city) => {
            const marked = markedIds.has(city.id);
            return (
              <li key={city.id}>
                <button
                  type="button"
                  disabled={marked}
                  onClick={() => mark(city)}
                  className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-2 text-left ${focusRing}`}
                >
                  <CityText city={city} />
                  {marked ? <span className="shrink-0 text-sm text-ink-muted">{text.alreadyMarked}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {/* Leitores de tela anunciam o resultado da busca e o que foi salvo. */}
      <p role="status" className={`mt-2 min-h-5 text-sm ${message.failed ? "font-medium text-danger" : "text-ink-muted"}`}>
        {message.text || statusText(search.status, search.cities.length)}
      </p>

      <h2 ref={listTitle} tabIndex={-1} className="mt-4 text-lg font-semibold outline-none">
        {shown.length > 0 ? text.count(shown.length) : text.empty}
      </h2>
      {mode === "profile" && shown.length > 0 ? <p className="text-sm text-ink-muted">{text.yearHint}</p> : null}

      {shown.length > 0 ? (
        <ul className="mt-2 divide-y divide-line rounded-card bg-surface px-4">
          {shown.map((city) => (
            <li key={city.id} className="flex items-center gap-2 py-2">
              <CityText city={city} />
              {mode === "profile" ? (
                <select
                  aria-label={text.yearLabel(city.name)}
                  value={city.visitedYear ?? ""}
                  onChange={(event) => changeYear(city, event.target.value ? Number(event.target.value) : null)}
                  className={`min-h-11 shrink-0 rounded-control border border-line bg-surface px-3 text-base text-ink ${focusRing}`}
                >
                  <option value="">{text.year}</option>
                  {yearOptions(currentYear).map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              ) : null}
              <button
                type="button"
                aria-label={text.remove(city.name)}
                onClick={() => unmark(city)}
                className={`-mr-2 flex size-11 shrink-0 items-center justify-center rounded-control text-ink-muted ${focusRing}`}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {mode === "signup" ? (
        // Sem nenhuma cidade, pular é o caminho normal: o passo é um convite, não uma obrigação.
        <Link
          href={shown.length > 0 ? "/mapa" : "/perfil"}
          aria-disabled={saving}
          // Sair antes de salvar abriria o mapa ainda sem a última cidade.
          onClick={(event) => {
            if (saving) event.preventDefault();
          }}
          className={`mt-6 flex min-h-12 items-center justify-center rounded-control px-6 font-semibold aria-disabled:opacity-60 ${focusRing} ${
            shown.length > 0 ? "bg-accent text-on-accent" : "border border-line"
          }`}
        >
          {saving ? text.saving : shown.length > 0 ? text.seeMap : text.skip}
        </Link>
      ) : null}
    </div>
  );
}

function CityText({ city }: { city: WorldCity }) {
  return (
    <span className="min-w-0 flex-1 break-words">
      <span className="block font-medium">{city.name}</span>
      <span className="block text-sm text-ink-muted">{cityPlace(city)}</span>
    </span>
  );
}

function statusText(status: CitySearchStatus, found: number): string {
  if (status === "searching") return text.searching;
  if (status === "failed") return text.searchFailed;
  if (status === "done") return found === 0 ? text.notFound : text.found(found);
  return "";
}

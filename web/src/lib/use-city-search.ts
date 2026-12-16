"use client";

import { useRef, useState } from "react";

import { CITY_SEARCH_MIN_LENGTH } from "./signup";

const SEARCH_DELAY_MS = 250;

export type CitySearchStatus = "idle" | "searching" | "done" | "failed";

/**
 * Busca de cidade enquanto a pessoa digita: espera uma pausa curta, e uma
 * resposta lenta não sobrescreve a de uma busca mais nova. Usada no cadastro
 * (só Brasil) e em "Já estive" (o mundo inteiro).
 */
export function useCitySearch<City>(search: (query: string) => Promise<{ cities: City[]; failed: boolean }>) {
  const [query, setQuery] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [status, setStatus] = useState<CitySearchStatus>("idle");

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRequest = useRef(0);

  function change(value: string) {
    setQuery(value);
    if (timer.current) clearTimeout(timer.current);
    lastRequest.current += 1;

    if (value.trim().length < CITY_SEARCH_MIN_LENGTH) {
      setCities([]);
      setStatus("idle");
      return;
    }

    setStatus("searching");
    const request = lastRequest.current;
    timer.current = setTimeout(async () => {
      // Sem internet, o pedido nem chega ao servidor.
      const result = await search(value).catch(() => ({ cities: [], failed: true }));
      if (request !== lastRequest.current) return;
      setCities(result.cities);
      setStatus(result.failed ? "failed" : "done");
    }, SEARCH_DELAY_MS);
  }

  return { query, cities, status, change, clear: () => change("") };
}

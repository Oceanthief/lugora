"use client";

import { useSyncExternalStore } from "react";

import type { Theme } from "./design-tokens";

const DARK = "(prefers-color-scheme: dark)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DARK);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * O tema do aparelho, que o app segue (os tokens trocam sozinhos pelo CSS).
 * Só o que o CSS não alcança precisa dele, como o estilo do mapa base. No
 * servidor, vale o claro.
 */
export function useColorScheme(): Theme {
  return useSyncExternalStore(
    subscribe,
    () => (window.matchMedia(DARK).matches ? "dark" : "light"),
    () => "light",
  );
}

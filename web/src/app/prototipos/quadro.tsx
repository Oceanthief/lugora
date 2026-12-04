"use client";

// Client Component: troca a versão, o tema e o carregamento na hora, sem
// recarregar. As duas versões chegam prontas do servidor.

import Link from "next/link";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

import { strings } from "@/content/pt-BR";
import type { Theme } from "@/lib/design-tokens";

const text = strings.prototypes.panel;
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const PrototypeTheme = createContext<Theme>("dark");

/** O tema escolhido no protótipo, para o mapa trocar de estilo junto. */
export function usePrototypeTheme(): Theme {
  return useContext(PrototypeTheme);
}

/*
 * As escolhas ficam no endereço (?versao=b&tema=claro&carregando=1), para um
 * link abrir a tela já do jeito certo. ?painel=0 esconde o botão, para prints.
 */
const URL_CHANGED = "prototipos:endereco";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(URL_CHANGED, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(URL_CHANGED, onChange);
  };
}

function setParam(key: string, value: string | null) {
  const params = new URLSearchParams(window.location.search);
  if (value === null) params.delete(key);
  else params.set(key, value);
  const query = params.toString();
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  window.dispatchEvent(new Event(URL_CHANGED));
}

type Version = "a" | "b";

export function PrototypeFrame({
  screen,
  names,
  versions,
  skeleton,
}: {
  screen: string;
  names: Record<Version, string>;
  versions: Record<Version, ReactNode>;
  skeleton: ReactNode;
}) {
  // No servidor não há endereço: a primeira pintura usa a versão A no tema escuro.
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const params = new URLSearchParams(search);
  const version: Version = params.get("versao") === "b" ? "b" : "a";
  const theme: Theme = params.get("tema") === "claro" ? "light" : "dark";
  const loading = params.get("carregando") === "1";
  const showPanel = params.get("painel") !== "0";

  // O tema vai no <body>, para a barra inferior do app trocar junto.
  useEffect(() => {
    document.body.dataset.theme = theme;
    return () => {
      delete document.body.dataset.theme;
    };
  }, [theme]);

  return (
    <PrototypeTheme value={theme}>
      {loading ? skeleton : versions[version]}
      {showPanel ? <Panel screen={screen} names={names} version={version} theme={theme} loading={loading} /> : null}
    </PrototypeTheme>
  );
}

function Panel({
  screen,
  names,
  version,
  theme,
  loading,
}: {
  screen: string;
  names: Record<Version, string>;
  version: Version;
  theme: Theme;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const themeName = theme === "dark" ? text.dark : text.light;
  const option = `flex min-h-11 w-full items-center rounded-control px-4 text-left font-semibold aria-pressed:bg-glow aria-pressed:text-on-glow ${focusRing}`;

  return (
    <div className="fixed top-3 right-3 z-50 flex flex-col items-end gap-2 text-sm text-ink">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="prototype-panel"
        aria-label={text.toggle(screen, version.toUpperCase(), themeName.toLowerCase())}
        onClick={() => setOpen((value) => !value)}
        className={`flex size-11 items-center justify-center rounded-full border border-line bg-surface text-base font-bold ${focusRing}`}
      >
        {version.toUpperCase()}
      </button>
      <div
        id="prototype-panel"
        role="group"
        aria-label={text.label}
        hidden={!open}
        className="w-72 rounded-card border border-line bg-surface p-3"
      >
        <p className="px-1 pb-1 text-xs font-semibold text-ink-muted">{text.version}</p>
        {(["a", "b"] as const).map((value) => (
          <button key={value} type="button" aria-pressed={version === value} onClick={() => setParam("versao", value)} className={option}>
            {names[value]}
          </button>
        ))}
        <p className="px-1 pt-3 pb-1 text-xs font-semibold text-ink-muted">{text.theme}</p>
        <div className="grid grid-cols-2 gap-1">
          {(["light", "dark"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              onClick={() => setParam("tema", value === "light" ? "claro" : "escuro")}
              className={option}
            >
              {value === "light" ? text.light : text.dark}
            </button>
          ))}
        </div>
        <div className="mt-3 border-t border-line pt-3">
          <button type="button" aria-pressed={loading} onClick={() => setParam("carregando", loading ? null : "1")} className={option}>
            {text.loading}
          </button>
          <Link href="/prototipos" className={`flex min-h-11 items-center px-4 font-semibold text-accent ${focusRing}`}>
            {text.all}
          </Link>
        </div>
      </div>
    </div>
  );
}

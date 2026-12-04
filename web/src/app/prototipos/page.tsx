import type { Metadata } from "next";
import Link from "next/link";

import { strings } from "@/content/pt-BR";

const text = strings.prototypes;
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const metadata: Metadata = {
  title: text.title,
  robots: { index: false },
};

const SCREENS = [
  { href: "/prototipos/mapa", screen: text.screens.map },
  { href: "/prototipos/perfil", screen: text.screens.profile },
  { href: "/prototipos/feed", screen: text.screens.feed },
] as const;

/** Índice da página temporária da Fatia 4.1, como a /estilos da Fatia 1. */
export default function PrototypesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 lg:py-10">
      <h1 className="text-2xl font-semibold">{text.title}</h1>
      <p className="mt-2 max-w-2xl">{text.intro}</p>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">{text.photosNote}</p>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">{text.howTo}</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-3">
        {SCREENS.map(({ href, screen }) => (
          <li key={href} className="rounded-card bg-surface p-4">
            <h2 className="text-lg font-semibold">{screen.title}</h2>
            <p className="mt-1 text-sm text-ink-muted">{screen.description}</p>
            <ul className="mt-3 flex flex-col gap-2">
              {(["a", "b"] as const).map((version) => (
                <li key={version}>
                  <Link
                    href={`${href}?versao=${version}`}
                    className={`flex min-h-11 items-center rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
                  >
                    {screen[version]}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

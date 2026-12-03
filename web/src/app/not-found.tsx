import type { Metadata } from "next";
import Link from "next/link";

import { strings } from "@/content/pt-BR";

const text = strings.errors;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const metadata: Metadata = { title: text.notFoundTitle };

/** Endereço que não existe: em português, com o caminho de volta para o mapa. */
export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-md flex-col items-start gap-4 px-4 py-6">
      <h1 className="text-2xl font-semibold">{text.notFoundTitle}</h1>
      <p className="text-ink-muted">{text.notFoundText}</p>
      <Link
        href="/mapa"
        className={`flex min-h-12 items-center rounded-control bg-accent px-6 font-semibold text-on-accent ${focusRing}`}
      >
        {text.goToMap}
      </Link>
    </section>
  );
}

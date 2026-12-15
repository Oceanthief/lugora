"use client";

// Client Component: o Next exige, porque a tela de erro precisa do botão "Tentar de novo".

import Link from "next/link";

import { strings } from "@/content/pt-BR";

const text = strings.errors;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Erro inesperado numa tela. A barra inferior continua no lugar, porque o
 * layout de fora não é afetado. Em produção, o Next não manda a mensagem do
 * erro do servidor para o navegador, só um código; por isso a tela não a mostra.
 */
export default function ErrorScreen({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className="mx-auto flex max-w-md flex-col items-start gap-4 px-4 py-6">
      <h1 className="text-2xl font-semibold">{text.errorTitle}</h1>
      <p className="text-ink-muted">{text.errorText}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className={`min-h-12 rounded-control bg-accent px-6 font-semibold text-on-accent ${focusRing}`}
        >
          {text.retry}
        </button>
        <Link
          href="/mapa"
          className={`flex min-h-12 items-center rounded-control border border-line px-6 font-semibold ${focusRing}`}
        >
          {text.goToMap}
        </Link>
      </div>
    </section>
  );
}

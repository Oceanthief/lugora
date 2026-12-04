"use client";

// Erro no próprio layout raiz (raro). Esta tela substitui o layout inteiro, então
// traz o próprio <html>, as cores dos tokens e o estilo global, como a
// documentação do Next pede para global-error.

import { strings } from "@/content/pt-BR";
import { tokensCss } from "@/lib/design-tokens";

import { urbanist } from "./fonts";
import "./globals.css";

const text = strings.errors;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR" className={`${urbanist.variable} h-full bg-canvas antialiased`}>
      <head>
        <title>{`${text.errorTitle} · ${strings.app.name}`}</title>
        <style>{tokensCss()}</style>
      </head>
      <body className="h-dvh bg-canvas font-sans text-ink">
        <section className="mx-auto flex max-w-md flex-col items-start gap-4 px-4 py-6">
          <h1 className="text-2xl font-semibold">{text.errorTitle}</h1>
          <p className="text-ink-muted">{text.errorText}</p>
          <button
            type="button"
            onClick={() => retry()}
            className={`min-h-12 rounded-control bg-accent px-6 font-semibold text-on-accent ${focusRing}`}
          >
            {text.retry}
          </button>
        </section>
      </body>
    </html>
  );
}

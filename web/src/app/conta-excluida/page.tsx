import type { Metadata } from "next";
import Link from "next/link";

import { strings } from "@/content/pt-BR";

const text = strings.accountDeleted;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const metadata: Metadata = { title: text.title };

/** Depois de excluir a conta (ADR 0018). Não depende da sessão: a conta já não existe. */
export default function AccountDeletedPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      <h1 className="text-2xl font-semibold">{text.title}</h1>
      <p className="mt-2 text-ink-muted">{text.text}</p>
      <Link
        href="/"
        className={`mt-4 flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
      >
        {text.home}
      </Link>
    </section>
  );
}

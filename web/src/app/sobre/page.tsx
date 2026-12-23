import type { Metadata } from "next";
import Link from "next/link";

import { strings } from "@/content/pt-BR";

const text = strings.about;
const linkClass = "inline-flex min-h-11 items-center font-semibold underline";

export const metadata: Metadata = { title: text.title };

/** Sobre: o que é o Lugora e a atribuição dos dados abertos (seção 10). Aberta a todo mundo. */
export default function AboutPage() {
  return (
    <article className="mx-auto max-w-md px-4 py-6">
      <h1 className="text-2xl font-semibold">{text.title}</h1>
      <p className="mt-2">{text.intro}</p>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">{text.dataTitle}</h2>
        <p className="mt-2">{text.dataIntro}</p>
        <dl className="mt-3 flex flex-col gap-3">
          {text.sources.map((source) => (
            <div key={source.name} className="rounded-card bg-surface p-4">
              <dt className="font-semibold">{source.name}</dt>
              <dd className="mt-1 text-sm">{source.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-ink-muted">{text.licensesText}</p>
        <a
          href={text.licensesUrl}
          target="_blank"
          rel="noreferrer"
          className={linkClass}
        >
          {text.licensesLink}
        </a>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">{text.placesCreatedTitle}</h2>
        <p className="mt-2">{text.placesCreatedText}</p>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">{text.legalTitle}</h2>
        <p className="mt-2 flex flex-wrap gap-x-4">
          <Link href="/termos" className={linkClass}>
            {text.termsLink}
          </Link>
          <Link href="/privacidade" className={linkClass}>
            {text.privacyLink}
          </Link>
        </p>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">{text.codeTitle}</h2>
        <p className="mt-2">{text.codeText}</p>
        <a
          href="https://github.com/Oceanthief/lugora"
          target="_blank"
          rel="noreferrer"
          className={linkClass}
        >
          {text.codeLink}
        </a>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">{text.contactTitle}</h2>
        <p className="mt-2 text-ink-muted">{text.contactText}</p>
      </section>
    </article>
  );
}

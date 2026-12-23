import Link from "next/link";

import { strings } from "@/content/pt-BR";
import type { Person } from "@/lib/supabase/follows";

const text = strings.follows;
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Uma pessoa numa lista: a inicial, o nome, o @ e, se for o caso, uma etiqueta. Abre o perfil. */
export function PersonCard({ person, tag }: { person: Person; tag?: string | null }) {
  return (
    <Link
      href={`/perfil/${person.username}`}
      aria-label={text.openProfile(person.name)}
      className={`flex items-center gap-3 rounded-card bg-surface p-4 ${focusRing}`}
    >
      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-on-accent">
        {person.name.trim().charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{person.name}</span>
        <span className="block truncate text-sm text-ink-muted">@{person.username}</span>
      </span>
      {tag ? <span className="shrink-0 rounded-control bg-glow px-3 py-0.5 text-sm font-medium text-on-glow">{tag}</span> : null}
    </Link>
  );
}

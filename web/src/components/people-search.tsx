import { PersonCard } from "@/components/person-card";
import { strings } from "@/content/pt-BR";
import { normalizePeopleQuery } from "@/lib/follows";
import { searchPeople } from "@/lib/supabase/follows";

const text = strings.follows;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Encontrar pessoas pelo nome ou pelo @ (Fatia 9, Entrega 1). Um formulário comum, que manda a
 * busca pelo endereço (`?q=`): funciona sem JavaScript e dá um link para compartilhar.
 */
export async function PeopleSearch({ userId, rawQuery }: { userId: string; rawQuery: string | undefined }) {
  const typed = rawQuery?.trim() ?? "";
  const query = normalizePeopleQuery(rawQuery);
  const people = query ? await searchPeople(query, userId) : [];

  return (
    <section aria-labelledby="people-title" className="rounded-card bg-surface p-4">
      <h2 id="people-title" className="font-semibold">
        {text.peopleTitle}
      </h2>
      <form method="get" action="/feed" className="mt-3 flex items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{text.peopleLabel}</span>
          <input
            type="search"
            name="q"
            defaultValue={typed}
            autoComplete="off"
            aria-describedby="people-hint"
            className={`mt-1 block min-h-11 w-full rounded-control border border-line bg-canvas px-4 text-base text-ink ${focusRing}`}
          />
        </label>
        <button type="submit" className={`min-h-11 shrink-0 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent ${focusRing}`}>
          {text.peopleSearch}
        </button>
      </form>
      <p id="people-hint" className="mt-2 text-sm text-ink-muted">
        {text.peopleHint}
      </p>

      {typed && !query ? <p role="status" className="mt-3 text-sm text-ink-muted">{text.peopleTooShort}</p> : null}
      {query ? (
        people.length === 0 ? (
          <p role="status" className="mt-3 text-sm text-ink-muted">
            {text.peopleEmpty(query)}
          </p>
        ) : (
          <>
            <h3 className="sr-only">{text.peopleResults(query)}</h3>
            <ul className="mt-3 flex flex-col gap-2" aria-label={text.peopleResults(query)}>
              {people.map((person) => (
                <li key={person.userId}>
                  <PersonCard person={person} tag={person.isPrivate ? text.privateTag : null} />
                </li>
              ))}
            </ul>
          </>
        )
      ) : null}
    </section>
  );
}

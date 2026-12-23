"use client";

// Client Component: desbloquear na hora, item a item.

import { useState, useTransition } from "react";

import { unblockUser } from "@/app/moderacao/actions";
import { strings } from "@/content/pt-BR";
import type { BlockedPerson } from "@/lib/supabase/moderation";

const text = strings.settings;
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** "Pessoas bloqueadas" nas Configurações (seção 7.13): nome, @ e "Desbloquear". */
export function BlockedPeople({
  userId,
  people,
}: {
  userId: string;
  people: BlockedPerson[];
}) {
  const [items, setItems] = useState(people);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();

  function unblock(person: BlockedPerson) {
    setFailed(false);
    setMessage(null);
    startTransition(async () => {
      const result = await unblockUser(person.userId, userId);
      if (!result.ok) {
        if ("sessionChanged" in result && result.sessionChanged) {
          window.location.reload();
          return;
        }
        setFailed(true);
        return;
      }
      setItems((current) =>
        current.filter((item) => item.userId !== person.userId),
      );
      setMessage(text.unblocked(person.name));
    });
  }

  return (
    <section
      aria-labelledby="settings-blocked"
      className="rounded-card bg-surface p-4"
    >
      <h2 id="settings-blocked" className="font-semibold">
        {text.blockedTitle}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">{text.blockedHint}</p>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">{text.blockedEmpty}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {items.map((person) => (
            <li key={person.userId} className="flex items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {person.name}
                </span>
                <span className="block truncate text-sm text-ink-muted">
                  @{person.username}
                </span>
              </span>
              <button
                type="button"
                onClick={() => unblock(person)}
                className={`min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
              >
                {text.unblock}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p
        role="status"
        className={`mt-2 text-sm ${failed ? "font-medium text-danger" : "text-ink-muted"}`}
      >
        {failed ? text.failed : (message ?? "")}
      </p>
    </section>
  );
}

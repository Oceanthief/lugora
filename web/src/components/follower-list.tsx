"use client";

// Client Component: aceitar, recusar e tirar seguidoras na hora, item a item.

import Link from "next/link";
import { useState, useTransition } from "react";

import { acceptFollower, removeFollower, type FollowerResult } from "@/app/perfil/seguidores/actions";
import { strings } from "@/content/pt-BR";
import type { FollowEntry } from "@/lib/supabase/follows";

const text = strings.follows;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const smallPrimary = `inline-flex min-h-11 items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-on-accent aria-disabled:opacity-60 ${focusRing}`;
const smallSecondary = `inline-flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-sm font-semibold aria-disabled:opacity-60 ${focusRing}`;

/** Quem segue a pessoa: primeiro os pedidos para responder, depois as seguidoras. Só ela vê. */
export function FollowerList({ userId, entries }: { userId: string; entries: FollowEntry[] }) {
  const [items, setItems] = useState(entries);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function run(entry: FollowEntry, action: () => Promise<FollowerResult>, apply: () => void) {
    setFailedId(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        if ("sessionChanged" in result && result.sessionChanged) {
          window.location.reload();
          return;
        }
        setFailedId(entry.userId);
        return;
      }
      apply();
    });
  }

  const requests = items.filter((entry) => entry.status === "pending");
  const followers = items.filter((entry) => entry.status === "active");

  return (
    <>
      {requests.length > 0 ? (
        <section aria-labelledby="follow-requests" className="mt-4 rounded-card bg-glow p-4 text-on-glow">
          <h2 id="follow-requests" className="font-semibold">
            {text.requestsTitle}
          </h2>
          <p className="mt-1 text-sm">{text.requestsNote}</p>
          <ul className="mt-3 flex flex-col gap-3">
            {requests.map((entry) => (
              <li key={entry.userId} className="flex flex-wrap items-center gap-2">
                <PersonLink entry={entry} />
                <button
                  type="button"
                  className={smallPrimary}
                  onClick={() =>
                    run(
                      entry,
                      () => acceptFollower(entry.userId, userId),
                      () => setItems((current) => current.map((item) => (item.userId === entry.userId ? { ...item, status: "active" } : item))),
                    )
                  }
                >
                  {text.accept}
                </button>
                <button
                  type="button"
                  className={smallSecondary}
                  onClick={() =>
                    run(
                      entry,
                      () => removeFollower(entry.userId, userId),
                      () => setItems((current) => current.filter((item) => item.userId !== entry.userId)),
                    )
                  }
                >
                  {text.reject}
                </button>
                {failedId === entry.userId ? <p role="alert" className="w-full text-sm font-medium text-danger">{text.failed}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {followers.length === 0 ? (
        <p className="mt-4 rounded-card bg-surface p-4 text-ink-muted">{text.followersEmpty}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {followers.map((entry) => (
            <li key={entry.userId} className="flex flex-wrap items-center gap-2 rounded-card bg-surface p-4">
              <PersonLink entry={entry} />
              <button
                type="button"
                className={smallSecondary}
                onClick={() =>
                  run(
                    entry,
                    () => removeFollower(entry.userId, userId),
                    () => setItems((current) => current.filter((item) => item.userId !== entry.userId)),
                  )
                }
              >
                {text.remove}
              </button>
              {failedId === entry.userId ? <p role="alert" className="w-full text-sm font-medium text-danger">{text.failed}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function PersonLink({ entry }: { entry: FollowEntry }) {
  return (
    <Link href={`/perfil/${entry.username}`} className={`min-w-0 flex-1 ${focusRing}`} aria-label={text.openProfile(entry.name)}>
      <span className="block truncate font-semibold">{entry.name}</span>
      <span className="block truncate text-sm text-ink-muted">@{entry.username}</span>
    </Link>
  );
}

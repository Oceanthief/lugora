"use client";

// Client Component: seguir e deixar de seguir sem sair do perfil, mostrando o que aconteceu.

import { useState, useTransition } from "react";

import { follow, unfollow, type FollowResult } from "@/app/perfil/[username]/actions";
import { strings } from "@/content/pt-BR";
import type { FollowState } from "@/lib/follows";

const text = strings.follows;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const primary = `flex min-h-11 w-full items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-on-accent aria-disabled:opacity-60 ${focusRing}`;
const secondary = `flex min-h-11 w-full items-center justify-center rounded-control border border-line px-4 text-sm font-semibold aria-disabled:opacity-60 ${focusRing}`;

/**
 * O botão de seguir no perfil de outra pessoa (seção 7.13). Perfil privado pede para seguir; o
 * banco decide se a relação já vale ou se fica como pedido. Deixar de seguir e cancelar o pedido
 * são a mesma ação, apagar a relação.
 */
export function FollowButton({
  userId,
  targetUserId,
  targetName,
  isPrivate,
  initialState,
}: {
  userId: string;
  targetUserId: string;
  targetName: string;
  isPrivate: boolean;
  initialState: FollowState;
}) {
  const [state, setState] = useState<FollowState>(initialState);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<FollowResult>) {
    setFailed(false);
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        if ("sessionChanged" in result && result.sessionChanged) {
          window.location.reload();
          return;
        }
        setFailed(true);
        return;
      }
      setState(result.state);
      setMessage(result.state === "pending" ? text.requested : result.state === "active" ? text.nowFollowing(targetName) : null);
    });
  }

  const label = state === "active" ? text.unfollow : state === "pending" ? text.cancelRequest : isPrivate ? text.requestFollow : text.follow;

  return (
    <div>
      <button
        type="button"
        onClick={() => run(() => (state === "none" ? follow(targetUserId, userId) : unfollow(targetUserId, userId)))}
        aria-disabled={pending}
        aria-describedby="follow-status"
        className={state === "none" ? primary : secondary}
      >
        {pending ? text.working : label}
      </button>
      <p id="follow-status" role="status" className={`mt-2 text-sm ${failed ? "font-medium text-danger" : "text-ink-muted"}`}>
        {failed ? text.failed : (message ?? "")}
      </p>
    </div>
  );
}

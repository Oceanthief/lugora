import type { ReactNode } from "react";

import type { StoredPhoto } from "@/lib/photos";

/**
 * O topo do perfil (identidade.md, "Perfil"): a capa, o avatar com a inicial, o nome, o @, a bio, a
 * cidade (quando pode aparecer) e os números. Serve ao próprio perfil e ao de outra pessoa: quem monta
 * decide o que entra. A capa é a foto do primeiro favorito; sem foto, uma faixa de cor.
 */
export function ProfileHeader({
  name,
  username,
  bio,
  homeCity,
  cover,
  coverAlt,
  numbers,
  numbersLabel,
  children,
}: {
  name: string;
  username: string;
  bio: string | null;
  homeCity: string | null;
  cover: StoredPhoto | null;
  coverAlt: string;
  numbers: readonly { label: string; value: number }[];
  numbersLabel: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <div className="h-32 overflow-hidden rounded-card bg-glow">
        {cover ? (
          // Link temporário da pasta privada, que o next/image não otimiza.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover.url} alt={cover.altText ?? coverAlt} className="size-full object-cover" />
        ) : null}
      </div>
      <div className="flex items-end gap-4 px-2">
        <span
          aria-hidden="true"
          className="-mt-8 flex size-16 shrink-0 items-center justify-center rounded-full border-4 border-canvas bg-accent text-2xl font-semibold text-on-accent"
        >
          {name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 pb-1">
          <h1 className="truncate text-2xl font-semibold">{name}</h1>
          <p className="text-ink-muted">@{username}</p>
        </div>
      </div>
      {bio ? <p className="mt-3 px-2 text-ink">{bio}</p> : null}
      {homeCity ? <p className="mt-1 px-2 text-sm text-ink-muted">{homeCity}</p> : null}

      {children}

      <h2 className="sr-only">{numbersLabel}</h2>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        {numbers.map(({ label, value }) => (
          <div key={label} className="rounded-card bg-surface p-4">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="text-3xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

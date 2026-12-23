import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import { RatingPill } from "@/components/rating-pill";
import type { FavoriteSlot } from "@/lib/profile-visual";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Os favoritos, lado a lado, em retratos 3:4 com a nota (identidade.md, "Perfil"). No próprio perfil,
 * os lugares vazios são o convite para escolher. No perfil de outra pessoa, sem favoritos visíveis a
 * seção some.
 */
export function FavoritesRow({
  slots,
  max,
  title,
  edit,
  emptyText,
  photoAlt,
}: {
  slots: readonly FavoriteSlot[];
  max: number;
  title: string;
  /** Só no próprio perfil: o endereço e o rótulo para escolher ou mudar. */
  edit?: { href: string; label: string };
  emptyText?: string;
  photoAlt: (place: string) => string;
}) {
  if (slots.length === 0 && !edit) return null;
  const emptySlots = edit ? Math.max(0, max - slots.length) : 0;

  return (
    <section aria-labelledby="favorites-title" className="mt-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="favorites-title" className="text-lg font-semibold">
          {title}
        </h2>
        {edit && slots.length > 0 ? (
          <Link href={edit.href} className={`inline-flex min-h-11 items-center text-sm font-semibold underline ${focusRing}`}>
            {edit.label}
          </Link>
        ) : null}
      </div>
      {slots.length === 0 && emptyText ? <p className="mt-1 text-sm text-ink-muted">{emptyText}</p> : null}
      <ul className="mt-3 grid grid-cols-4 gap-2">
        {slots.map((slot) => (
          <li key={slot.placeId} className="relative aspect-[3/4] overflow-hidden rounded-card bg-glow">
            {slot.photo ? (
              // Link temporário da pasta privada, que o next/image não otimiza.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={slot.photo.thumbnailUrl}
                alt={slot.photo.altText ?? photoAlt(slot.placeName)}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <CategoryIcon category={slot.category} />
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-1 bg-surface/90 p-1.5">
              <p className="w-full truncate text-xs font-semibold text-ink">{slot.placeName}</p>
              <RatingPill rating={slot.rating} />
            </div>
          </li>
        ))}
        {edit
          ? Array.from({ length: emptySlots }, (_, index) => (
              <li key={`empty-${index}`} className="aspect-[3/4]">
                <Link
                  href={edit.href}
                  className={`flex size-full items-center justify-center rounded-card border border-dashed border-line text-2xl text-ink-muted ${focusRing}`}
                >
                  <span aria-hidden="true">+</span>
                  <span className="sr-only">{edit.label}</span>
                </Link>
              </li>
            ))
          : null}
      </ul>
    </section>
  );
}

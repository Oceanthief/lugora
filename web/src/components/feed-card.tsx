import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import {
  ModerationMenu,
  type ReportableItem,
} from "@/components/moderation-menu";
import { RatingPill } from "@/components/rating-pill";
import { strings } from "@/content/pt-BR";
import { categoryLabel } from "@/lib/category-label";
import type { FeedItem } from "@/lib/feed";
import { formatVisitDate } from "@/lib/format";

const text = strings.feed;
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Uma visita no feed (identidade.md, "Feed", versão A): quem visitou, a foto grande em 4:3 quando
 * houver, o lugar, a nota e as ocasiões. Sem foto, o ícone da categoria fica ao lado do nome. Só a
 * data da visita, nunca a hora.
 */
export function FeedCard({
  item,
  eager = false,
  userId,
}: {
  item: FeedItem;
  eager?: boolean;
  userId: string;
}) {
  const reportable: ReportableItem[] = [
    { target: "visit", id: item.id, label: strings.moderation.reportVisit },
    ...(item.photo
      ? [
          {
            target: "photo" as const,
            id: item.photo.id,
            label: strings.moderation.reportPhoto,
          },
        ]
      : []),
  ];
  const occasionLabels = strings.occasions as Record<
    string,
    string | undefined
  >;
  const occasions = item.occasions.flatMap((tag) =>
    occasionLabels[tag] ? [{ tag, label: occasionLabels[tag] }] : [],
  );

  return (
    <article className="overflow-hidden rounded-card bg-surface">
      <header className="flex items-center gap-3 px-4 pt-4">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-on-accent"
        >
          {item.user.name.trim().charAt(0).toUpperCase()}
        </span>
        <p className="min-w-0 flex-1 text-sm">
          <Link
            href={`/perfil/${item.user.username}`}
            className={`font-semibold ${focusRing}`}
            aria-label={text.openProfile(item.user.name)}
          >
            {item.user.name}
          </Link>{" "}
          <span className="text-ink-muted">{text.visited}</span>
        </p>
        <time
          dateTime={item.visitedOn}
          className="shrink-0 text-sm text-ink-muted"
        >
          {formatVisitDate(item.visitedOn)}
        </time>
        {/* Denunciar a visita ou a foto, e bloquear a pessoa (seção 7.13). */}
        <ModerationMenu
          userId={userId}
          person={{ id: item.user.id, name: item.user.name }}
          items={reportable}
          afterBlock="refresh"
        />
      </header>

      {item.photo ? (
        // Link temporário da pasta privada, que o next/image não otimiza.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.photo.url}
          alt={
            item.photo.altText ?? text.photoAlt(item.user.name, item.placeName)
          }
          width={item.photo.width}
          height={item.photo.height}
          loading={eager ? "eager" : "lazy"}
          className="mt-3 aspect-[4/3] w-full object-cover"
        />
      ) : null}

      <div className="flex items-start gap-3 p-4 pb-0">
        {item.photo ? null : <CategoryIcon category={item.category} />}
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-tight font-semibold">
            {item.placeName}
          </h3>
          <p className="text-sm text-ink-muted">
            {strings.placeIn(categoryLabel(item.category), item.cityName)}
          </p>
        </div>
        <RatingPill rating={item.rating} />
      </div>

      {occasions.length > 0 ? (
        <ul className="flex flex-wrap gap-2 px-4 pt-3" aria-label="Ocasiões">
          {occasions.map(({ tag, label }) => (
            <li
              key={tag}
              className="rounded-control bg-glow px-3 py-1 text-xs font-semibold text-on-glow"
            >
              {label}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="pb-4" />
    </article>
  );
}

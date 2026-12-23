import { CategoryIcon } from "@/components/category-icon";
import { RatingPill } from "@/components/rating-pill";
import { categoryLabel } from "@/lib/category-label";
import { formatVisitDate } from "@/lib/format";
import { dayOf, monthLabel, type DiaryMonth } from "@/lib/profile-visual";

/**
 * O Diário (identidade.md, "Perfil"): as visitas por mês, com o dia em destaque, a miniatura, o nome e
 * a nota. O selo "1º a registrar" (seção 7.2) só vem nas visitas em que o banco o confirmou para quem
 * está vendo. Só a data da visita, nunca a hora.
 */
export function Diary({
  months,
  monthNames,
  title,
  emptyText,
  badgeLabel,
  photoAlt,
}: {
  months: readonly DiaryMonth[];
  monthNames: readonly string[];
  title: string;
  emptyText: string;
  badgeLabel: string;
  photoAlt: (place: string) => string;
}) {
  return (
    <section aria-labelledby="diary-title" className="mt-6">
      <h2 id="diary-title" className="text-lg font-semibold">
        {title}
      </h2>
      {months.length === 0 ? <p className="mt-3 rounded-card bg-surface p-4 text-ink-muted">{emptyText}</p> : null}
      {months.map((group) => (
        <section key={group.month} aria-labelledby={`month-${group.month}`} className="mt-4">
          <h3 id={`month-${group.month}`} className="text-sm font-semibold text-ink-muted">
            {monthLabel(group.month, monthNames)}
          </h3>
          <ol className="mt-2 flex flex-col gap-2">
            {group.visits.map((visit) => (
              <li key={visit.id} className="flex items-center gap-3 rounded-card bg-surface p-3">
                <time dateTime={visit.visitedOn} className="w-8 shrink-0 text-center text-2xl font-semibold tabular-nums">
                  <span aria-hidden="true">{dayOf(visit.visitedOn)}</span>
                  <span className="sr-only">{formatVisitDate(visit.visitedOn)}</span>
                </time>
                {visit.photo ? (
                  // Link temporário da pasta privada, que o next/image não otimiza.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={visit.photo.thumbnailUrl}
                    alt={visit.photo.altText ?? photoAlt(visit.placeName)}
                    className="size-14 shrink-0 rounded-card object-cover"
                  />
                ) : (
                  <CategoryIcon category={visit.category} />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{visit.placeName}</p>
                  <p className="text-sm text-ink-muted">{categoryLabel(visit.category)}</p>
                  {visit.isFirst ? (
                    <span className="mt-1 inline-block rounded-control border border-line px-2 py-0.5 text-xs font-semibold text-ink">
                      {badgeLabel}
                    </span>
                  ) : null}
                </div>
                <RatingPill rating={visit.rating} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>
  );
}

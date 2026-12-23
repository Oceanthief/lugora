import { CategoryIcon } from "@/components/category-icon";
import { strings } from "@/content/pt-BR";
import type { TrendingPlace } from "@/lib/feed";

const text = strings.feed;

function TrendingPhoto({
  place,
  className,
}: {
  place: TrendingPlace;
  className: string;
}) {
  if (place.photo) {
    return (
      // Link temporário da pasta privada, que o next/image não otimiza.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={place.photo.thumbnailUrl}
        alt=""
        loading="lazy"
        className={`${className} object-cover`}
      />
    );
  }
  return (
    <span className={`${className} flex items-center justify-center bg-glow`}>
      <CategoryIcon category={place.category} />
    </span>
  );
}

/**
 * "Em alta na cidade" (decisão de 04/12/2026): os lugares com mais pessoas diferentes nas últimas
 * semanas, só com visitas públicas. No celular, uma fileira que rola para o lado (CSS scroll-snap, sem
 * biblioteca), que recebe o foco do teclado para rolar com as setas. No computador, uma lista na
 * coluna da direita. Vazio, não aparece.
 */
export function TrendingPlaces({
  places,
  weeks,
  layout,
  id,
}: {
  places: readonly TrendingPlace[];
  weeks: number;
  layout: "row" | "list";
  id: string;
}) {
  if (places.length === 0) return null;
  const city = places[0].cityName;

  if (layout === "list") {
    return (
      <section aria-labelledby={id} className="rounded-card bg-surface p-4">
        <h2 id={id} className="font-semibold">
          {text.trendingTitle(city)}
        </h2>
        <p className="text-sm text-ink-muted">{text.trendingNote(weeks)}</p>
        <ol className="mt-3 flex flex-col gap-3">
          {places.map((place, index) => (
            <li key={place.placeId} className="flex items-center gap-3">
              <span
                className="w-4 text-center font-semibold text-ink-muted tabular-nums"
                aria-label={text.trendingPosition(index + 1)}
              >
                {index + 1}
              </span>
              <TrendingPhoto
                place={place}
                className="size-11 shrink-0 overflow-hidden rounded-xl"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{place.name}</p>
                <p className="text-xs text-ink-muted">
                  {text.trendingPeople(place.people)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <section aria-labelledby={id} className="-mx-4">
      <div className="px-4">
        <h2 id={id} className="text-lg font-semibold">
          {text.trendingTitle(city)}
        </h2>
        <p className="text-sm text-ink-muted">{text.trendingNote(weeks)}</p>
      </div>
      <ol
        tabIndex={0}
        aria-labelledby={id}
        className="mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {places.map((place, index) => (
          <li key={place.placeId} className="w-36 shrink-0 snap-start">
            <div className="relative">
              <TrendingPhoto
                place={place}
                className="aspect-square w-full overflow-hidden rounded-2xl"
              />
              <span
                className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-full bg-surface text-sm font-bold tabular-nums"
                aria-label={text.trendingPosition(index + 1)}
              >
                {index + 1}
              </span>
            </div>
            <h3 className="mt-2 line-clamp-2 text-sm leading-tight font-semibold">
              {place.name}
            </h3>
            <p className="text-xs text-ink-muted">
              {text.trendingPeople(place.people)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

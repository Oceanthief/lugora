import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Fragment, Suspense } from "react";

import { CategoryIcon } from "@/components/category-icon";
import { FeedCard } from "@/components/feed-card";
import { PeopleSearch } from "@/components/people-search";
import { RatingPill } from "@/components/rating-pill";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { TrendingPlaces } from "@/components/trending-places";
import { strings } from "@/content/pt-BR";
import {
  feedLimit,
  hasMore,
  latestPlaces,
  pagesFromQuery,
  TRENDING_AFTER,
  weeksFromDays,
} from "@/lib/feed";
import {
  getFeed,
  getFeedPageSize,
  getTrending,
  getTrendingWindowDays,
} from "@/lib/supabase/feed";
import { hasProfile } from "@/lib/supabase/profile";
import { getCurrentUser } from "@/lib/supabase/session";
import { getMyVisitedPlaces } from "@/lib/supabase/visits";

const text = strings.feed;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const secondaryLink = `flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-center text-sm font-semibold ${focusRing}`;

export const metadata: Metadata = { title: text.title };

type SearchParams = Promise<{
  q?: string | string[];
  mais?: string | string[];
}>;

/**
 * O feed (seção 7.13; identidade.md, "Feed", versão A): as visitas de quem você segue, da mais
 * recente para a mais antiga, com a foto grande quando houver. No celular, o "Em alta" entra depois da
 * segunda visita; no computador, fica na coluna da direita, com os seus últimos lugares embaixo.
 */
export default function FeedPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <section className="mx-auto max-w-md px-4 py-6 lg:max-w-5xl">
      <h1 className="text-2xl font-semibold">{text.title}</h1>
      <p className="mt-1 text-ink-muted">{text.subtitle}</p>
      {/* A sessão e a busca vêm do pedido; por isso esta parte fica no Suspense. */}
      <Suspense
        fallback={<p className="mt-6 text-ink-muted">{text.loading}</p>}
      >
        <FeedContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function FeedContent({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (!user)
    return (
      <SignInPrompt
        title={text.signedOutTitle}
        text={text.signedOutText}
        action={text.signIn}
      />
    );
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  const { q, mais } = await searchParams;
  const rawQuery = Array.isArray(q) ? q[0] : q;
  const pages = pagesFromQuery(mais);
  const [pageSize, windowDays] = await Promise.all([
    getFeedPageSize(),
    getTrendingWindowDays(),
  ]);
  const limit = feedLimit(pages, pageSize);
  const [items, trending, myPlaces] = await Promise.all([
    getFeed(limit),
    getTrending(),
    getMyVisitedPlaces(),
  ]);
  const weeks = weeksFromDays(windowDays);
  const latest = latestPlaces(myPlaces);
  // A busca fica aberta quando a pessoa procurou algo ou ainda não tem o que ver.
  const searchOpen = Boolean(rawQuery) || items.length === 0;

  return (
    <div className="mt-4 lg:grid lg:grid-cols-[1fr_20rem] lg:items-start lg:gap-8">
      <div>
        {/* Encontrar pessoas para seguir (Entrega 1). Fechado, ocupa uma linha. */}
        <details open={searchOpen} className="group rounded-card bg-surface">
          <summary
            className={`flex min-h-12 cursor-pointer list-none items-center justify-between rounded-card px-4 font-semibold ${focusRing}`}
          >
            {text.findPeople}
            <span
              aria-hidden="true"
              className="text-ink-muted transition-transform group-open:rotate-180"
            >
              ⌄
            </span>
          </summary>
          <div className="px-4 pb-4">
            <PeopleSearch userId={user.id} rawQuery={rawQuery} />
          </div>
        </details>

        {items.length === 0 ? (
          <p className="mt-4 rounded-card bg-surface p-4 text-ink-muted">
            {text.empty}
          </p>
        ) : (
          <ol className="mt-4 flex flex-col gap-3" aria-label={text.listLabel}>
            {items.map((item, index) => (
              <Fragment key={item.id}>
                <li>
                  <FeedCard item={item} eager={index === 0} userId={user.id} />
                </li>
                {/* No celular, o "Em alta" entra depois da segunda visita; no computador, fica ao lado. */}
                {index === TRENDING_AFTER - 1 ||
                (items.length < TRENDING_AFTER &&
                  index === items.length - 1) ? (
                  <li
                    className="lg:hidden"
                    aria-label={
                      trending[0]
                        ? text.trendingTitle(trending[0].cityName)
                        : undefined
                    }
                  >
                    <TrendingPlaces
                      places={trending}
                      weeks={weeks}
                      layout="row"
                      id="trending-row"
                    />
                  </li>
                ) : null}
              </Fragment>
            ))}
          </ol>
        )}
        {items.length === 0 ? (
          <div className="mt-4 lg:hidden">
            <TrendingPlaces
              places={trending}
              weeks={weeks}
              layout="row"
              id="trending-row"
            />
          </div>
        ) : null}
        {hasMore(items.length, limit) ? (
          <Link
            href={`/feed?mais=${pages + 1}${rawQuery ? `&q=${encodeURIComponent(rawQuery)}` : ""}`}
            className={`mt-4 ${secondaryLink}`}
            scroll={false}
          >
            {text.loadMore}
          </Link>
        ) : null}
      </div>

      {/* No computador, a sobra de largura vira uma coluna com o "Em alta" e os seus últimos lugares. */}
      <aside className="hidden lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-3">
        <TrendingPlaces
          places={trending}
          weeks={weeks}
          layout="list"
          id="trending-list"
        />
        <section
          aria-labelledby="your-latest"
          className="rounded-card bg-surface p-4"
        >
          <h2 id="your-latest" className="font-semibold">
            {text.yourLatestTitle}
          </h2>
          {latest.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">
              {text.yourLatestEmpty}
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {latest.map((place) => (
                <li key={place.id} className="flex items-center gap-3">
                  <CategoryIcon category={place.category} />
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold">
                    {place.name}
                  </p>
                  <RatingPill rating={place.rating} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}

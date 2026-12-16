import type { Metadata } from "next";
import type { ReactNode } from "react";

import { CategoryIcon } from "@/components/category-icon";
import { RatingPill } from "@/components/rating-pill";
import { strings } from "@/content/pt-BR";
import { categoryLabel } from "@/lib/category-label";
import { formatVisitDate } from "@/lib/format";

import { diary, feed, initials, trending, type FeedEntry } from "../dados";
import { Avatar, Bone, PlacePhoto } from "../foto";
import { PrototypeFrame } from "../quadro";

const text = strings.prototypes;
const feedText = strings.prototypes.feed;

export const metadata: Metadata = {
  title: `${text.title}: ${text.screens.feed.title}`,
  robots: { index: false },
};

export default function FeedPrototypePage() {
  return (
    <PrototypeFrame
      screen={text.screens.feed.title}
      names={{ a: text.screens.feed.a, b: text.screens.feed.b }}
      versions={{ a: <FeedA />, b: <FeedB /> }}
      skeleton={<FeedSkeleton />}
    />
  );
}

/* ---------- Versão A: lista do mais recente (seção 7.13) ---------- */

function FeedA() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 lg:grid lg:grid-cols-[1fr_20rem] lg:gap-10 lg:px-8 lg:pt-8">
      <div className="mx-auto w-full max-w-xl">
        <h1 className="pr-14 text-2xl font-semibold lg:pr-0">{strings.feed.title}</h1>
        <p className="mt-1 text-sm text-ink-muted">{strings.feed.subtitle}</p>
        <ul className="mt-4 flex flex-col gap-3">
          {feed(10).map((entry, index) => (
            <li key={entry.visit.id}>
              <FeedCard entry={entry} eager={index === 0} />
              {/* No celular, o "Em alta" entra depois da segunda visita. No computador, ele fica ao lado. */}
              {index === 1 ? (
                <div className="-mx-4 pb-3 lg:hidden">
                  <Row id="em-alta-a-cel" title={feedText.trending} note={feedText.trendingNote}>
                    {trending(8).map(({ place, people, photo }, position) => (
                      <li key={place.id} className="w-36 shrink-0 snap-start">
                        <div className="relative">
                          <PlacePhoto
                            photo={photo}
                            category={place.category}
                            name={place.name}
                            decorative
                            sizes="144px"
                            className="aspect-square w-full rounded-2xl"
                            iconClassName="size-9"
                          />
                          <span className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-full bg-surface text-sm font-bold tabular-nums">
                            {position + 1}
                          </span>
                        </div>
                        <h3 className="mt-2 line-clamp-2 text-sm leading-tight font-semibold">{place.name}</h3>
                        <p className="text-xs text-ink-muted">{feedText.people(people)}</p>
                      </li>
                    ))}
                  </Row>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      {/* No computador, a sobra de largura vira uma coluna com o resto do feed. */}
      <aside className="hidden lg:sticky lg:top-8 lg:block lg:self-start">
        <section aria-labelledby="em-alta-a" className="rounded-card bg-surface p-4">
          <h2 id="em-alta-a" className="font-semibold">
            {feedText.trending}
          </h2>
          <p className="text-sm text-ink-muted">{feedText.trendingNote}</p>
          <ol className="mt-3 flex flex-col gap-3">
            {trending(5).map(({ place, people, photo }, index) => (
              <li key={place.id} className="flex items-center gap-3">
                <span className="w-4 text-center font-semibold text-ink-muted tabular-nums">{index + 1}</span>
                <PlacePhoto
                  photo={photo}
                  category={place.category}
                  name={place.name}
                  thumb
                  decorative
                  sizes="44px"
                  className="size-11 shrink-0 rounded-xl"
                  iconClassName="size-5"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{place.name}</p>
                  <p className="text-xs text-ink-muted">{feedText.people(people)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="seus-a" className="mt-3 rounded-card bg-surface p-4">
          <h2 id="seus-a" className="font-semibold">
            {feedText.yourLatest}
          </h2>
          <ul className="mt-3 flex flex-col gap-3">
            {diary()
              .slice(0, 4)
              .map(({ visit, place }) => (
                <li key={visit.id} className="flex items-center gap-3">
                  <CategoryIcon category={place.category} />
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold">{place.name}</p>
                  <RatingPill rating={visit.rating} />
                </li>
              ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}

/** Uma visita no feed. Com foto, a foto vem grande; sem foto, o ícone da categoria fica ao lado do nome. */
function FeedCard({ entry, eager }: { entry: FeedEntry; eager: boolean }) {
  const { visit, user, place, cityName, occasions, comment, hasPhoto, photo } = entry;
  return (
    <article className="overflow-hidden rounded-card bg-surface">
      <header className="flex items-center gap-3 px-4 pt-4">
        <Avatar initials={initials(user.name)} />
        <p className="min-w-0 flex-1 text-sm">
          <span className="font-semibold">{user.name}</span> {strings.feed.visited}
        </p>
        <p className="text-sm text-ink-muted">{formatVisitDate(visit.visitedOn)}</p>
      </header>
      {hasPhoto ? (
        <PlacePhoto
          photo={photo}
          category={place.category}
          name={place.name}
          sizes="(min-width: 640px) 576px, 100vw"
          eager={eager}
          className="mt-3 aspect-[4/3] w-full"
          iconClassName="size-14"
        />
      ) : null}
      <div className="flex items-start gap-3 p-4 pb-0">
        {hasPhoto ? null : <CategoryIcon category={place.category} />}
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-tight font-semibold">{place.name}</h2>
          <p className="text-sm text-ink-muted">{strings.placeIn(categoryLabel(place.category), cityName)}</p>
        </div>
        <RatingPill rating={visit.rating} />
      </div>
      {occasions.length > 0 ? (
        <ul className="flex flex-wrap gap-2 px-4 pt-3">
          {occasions.map((occasion) => (
            <li key={occasion} className="rounded-control bg-glow px-3 py-1 text-xs font-semibold text-on-glow">
              {strings.occasions[occasion]}
            </li>
          ))}
        </ul>
      ) : null}
      {comment ? <p className="px-4 pt-3">{comment}</p> : null}
      <div className="pb-4" />
    </article>
  );
}

/* ---------- Versão B: carrosséis ---------- */

function FeedB() {
  return (
    <div className="mx-auto max-w-6xl pt-6 lg:px-4 lg:pt-8">
      <h1 className="px-4 pr-16 text-2xl font-semibold">{strings.feed.title}</h1>

      <Row id="amigos-b" title={feedText.friendsRecent}>
        {feed(10).map((entry) => (
          <li key={entry.visit.id} className="w-64 shrink-0 snap-start lg:w-72">
            <FriendCard entry={entry} />
          </li>
        ))}
      </Row>

      <Row id="em-alta-b" title={feedText.trending} note={feedText.trendingNote}>
        {trending(8).map(({ place, people, photo }, index) => (
          <li key={place.id} className="w-36 shrink-0 snap-start lg:w-44">
            <div className="relative">
              <PlacePhoto
                photo={photo}
                category={place.category}
                name={place.name}
                decorative
                sizes="(min-width: 1024px) 176px, 144px"
                className="aspect-[3/4] w-full rounded-2xl"
                iconClassName="size-9"
              />
              <span className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-full bg-surface text-sm font-bold tabular-nums">
                {index + 1}
              </span>
            </div>
            <h3 className="mt-2 line-clamp-2 text-sm leading-tight font-semibold">{place.name}</h3>
            <p className="text-xs text-ink-muted">{feedText.people(people)}</p>
          </li>
        ))}
      </Row>

      <Row id="seus-b" title={feedText.yourLatest}>
        {diary()
          .slice(0, 10)
          .map(({ visit, place, photo }) => (
            <li key={visit.id} className="w-32 shrink-0 snap-start">
              <PlacePhoto
                photo={photo}
                category={place.category}
                name={place.name}
                thumb
                decorative
                sizes="128px"
                className="aspect-square w-full rounded-2xl"
                iconClassName="size-8"
              />
              <h3 className="mt-2 line-clamp-2 text-sm leading-tight font-semibold">{place.name}</h3>
              <div className="mt-1">
                <RatingPill rating={visit.rating} />
              </div>
            </li>
          ))}
      </Row>
    </div>
  );
}

/**
 * Uma fileira que rola para o lado, presa em cada cartão (CSS scroll-snap,
 * sem biblioteca). Ela recebe o foco do teclado, para rolar com as setas.
 */
function Row({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-6">
      <div className="px-4">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        {note ? <p className="text-sm text-ink-muted">{note}</p> : null}
      </div>
      <ul
        tabIndex={0}
        aria-labelledby={id}
        className="mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {children}
      </ul>
    </section>
  );
}

/** Cartão de foto: quem foi em cima, o lugar e a nota embaixo, num degradê da cor do fundo. */
function FriendCard({ entry }: { entry: FeedEntry }) {
  const { visit, user, place, photo } = entry;
  return (
    <article className="relative overflow-hidden rounded-card bg-surface">
      <PlacePhoto
        photo={photo}
        category={place.category}
        name={place.name}
        decorative
        sizes="(min-width: 1024px) 288px, 256px"
        className="aspect-[4/5] w-full"
        iconClassName="size-14"
      />
      <div className="absolute inset-x-0 top-0 flex items-center gap-2 p-3">
        <Avatar initials={initials(user.name)} className="size-8 border-2 border-surface text-xs" />
        <p className="rounded-control bg-surface px-2.5 py-1 text-xs font-semibold">{user.name}</p>
      </div>
      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-canvas via-canvas/85 to-transparent p-4 pt-14">
        <h3 className="text-lg leading-tight font-semibold">{place.name}</h3>
        <p className="text-sm text-ink-muted">{categoryLabel(place.category)}</p>
        <div className="mt-2 flex items-center gap-2">
          <RatingPill rating={visit.rating} />
          <span className="text-sm text-ink-muted">{formatVisitDate(visit.visitedOn)}</span>
        </div>
      </div>
    </article>
  );
}

/* ---------- Carregamento ---------- */

function FeedSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto max-w-xl px-4 pt-6 lg:pt-8">
      <h1 className="sr-only">{text.loading}</h1>
      <Bone className="h-7 w-24 rounded-control" />
      <Bone className="mt-2 h-4 w-72 max-w-full rounded-control" />
      <div className="mt-4 flex flex-col gap-3">
        {[0, 1].map((card) => (
          <div key={card} className="overflow-hidden rounded-card bg-surface">
            <div className="flex items-center gap-3 p-4">
              <Bone className="size-10 rounded-full" />
              <Bone className="h-4 w-40 rounded-control" />
            </div>
            <Bone className="aspect-[4/3] w-full" />
            <div className="flex flex-col gap-2 p-4">
              <Bone className="h-5 w-3/5 rounded-control" />
              <Bone className="h-4 w-2/5 rounded-control" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

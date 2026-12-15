import type { Metadata } from "next";

import { RatingPill } from "@/components/rating-pill";
import { strings } from "@/content/pt-BR";
import { categoryLabel } from "@/lib/category-label";
import { formatRating, formatSourceHost, formatVisitDate } from "@/lib/format";

import { Tabs } from "../abas";
import { coverPhoto, diary, favorites, profile, stats, wantToGo, type DiaryEntry, type ProtoPlace } from "../dados";
import { Avatar, Bone, PlacePhoto } from "../foto";
import { PrototypeFrame } from "../quadro";

const text = strings.prototypes;
const profileText = strings.prototypes.profile;

export const metadata: Metadata = {
  title: `${text.title}: ${text.screens.profile.title}`,
  robots: { index: false },
};

export default function ProfilePrototypePage() {
  return (
    <PrototypeFrame
      screen={text.screens.profile.title}
      names={{ a: text.screens.profile.a, b: text.screens.profile.b }}
      versions={{ a: <ProfileA />, b: <ProfileB /> }}
      skeleton={<ProfileSkeleton />}
    />
  );
}

/* ---------- Versão A: capa e diário ---------- */

function ProfileA() {
  const favs = favorites();
  const cover = coverPhoto ?? favs[0]?.photo;
  return (
    <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[22rem_1fr] lg:gap-10 lg:px-8 lg:pt-8">
      <header className="lg:sticky lg:top-8 lg:self-start">
        <div className="relative">
          <PlacePhoto
            photo={cover}
            category={favs[0]?.category ?? null}
            name={profile.name}
            decorative
            eager
            sizes="(min-width: 1024px) 352px, 100vw"
            className="h-44 w-full lg:h-40 lg:rounded-card"
            iconClassName="size-12"
          />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-canvas to-transparent lg:hidden" />
        </div>
        <div className="relative -mt-12 flex flex-col items-center px-4 text-center">
          <Avatar initials={profile.initials} className="size-24 border-4 border-canvas text-3xl" />
          <h1 className="mt-3 text-2xl font-semibold">{profile.name}</h1>
          <p className="text-sm text-ink-muted">@{profile.username}</p>
          <p className="mt-3 max-w-xs">{profileText.bio}</p>
          <Stats className="mt-4 w-full max-w-xs" />
          <button
            type="button"
            className="mt-4 min-h-11 rounded-control border border-line px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {profileText.edit}
          </button>
        </div>
      </header>

      <div className="px-4 pt-6 lg:px-0 lg:pt-0">
        <section aria-labelledby="favoritos-a">
          <h2 id="favoritos-a" className="text-sm font-semibold text-ink-muted">
            {profileText.favorites}
          </h2>
          <ul className="mt-2 grid grid-cols-4 gap-2 lg:gap-4">
            {favs.map((place) => (
              <li key={place.id}>
                <div className="relative">
                  <PlacePhoto
                    photo={place.photo}
                    category={place.category}
                    name={place.name}
                    decorative
                    sizes="(min-width: 1024px) 200px, 25vw"
                    className="aspect-[3/4] w-full rounded-2xl"
                    iconClassName="size-7"
                  />
                  <span className="absolute bottom-1.5 left-1.5 rounded-control bg-accent px-1.5 text-xs leading-5 font-semibold text-on-accent">
                    <span className="sr-only">{strings.ratingLabel} </span>
                    {formatRating(place.rating)}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-tight font-semibold">{place.name}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-6">
          <Tabs
            label={profileText.tabsLabel}
            tabs={[
              { id: "diario", label: profileText.tabs.diary, content: <DiaryByMonth /> },
              { id: "listas", label: profileText.tabs.lists, content: <ListsTab /> },
              { id: "quero-ir", label: profileText.tabs.wantToGo, content: <WantToGoTab /> },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function monthName(isoDate: string): string {
  const name = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${isoDate}T12:00:00Z`),
  );
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function byMonth(entries: readonly DiaryEntry[]): [string, DiaryEntry[]][] {
  const months = new Map<string, DiaryEntry[]>();
  for (const entry of entries) {
    const month = entry.visit.visitedOn.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), entry]);
  }
  return [...months.entries()];
}

function DiaryByMonth() {
  return (
    <ol className="flex flex-col gap-5">
      {byMonth(diary()).map(([month, entries]) => (
        <li key={month}>
          <h3 className="text-sm font-semibold text-ink-muted">{monthName(entries[0].visit.visitedOn)}</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {entries.map(({ visit, place, photo }) => (
              <li key={visit.id} className="flex items-center gap-3 rounded-card bg-surface p-3">
                <span aria-hidden="true" className="w-8 text-center text-2xl font-semibold tabular-nums">
                  {visit.visitedOn.slice(8)}
                </span>
                <span className="sr-only">{formatVisitDate(visit.visitedOn)}</span>
                <PlacePhoto
                  photo={photo}
                  category={place.category}
                  name={place.name}
                  thumb
                  decorative
                  sizes="48px"
                  className="size-12 shrink-0 rounded-xl"
                  iconClassName="size-5"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{place.name}</p>
                  <p className="text-sm text-ink-muted">{categoryLabel(place.category)}</p>
                </div>
                <RatingPill rating={visit.rating} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Versão B: grade de fotos ---------- */

function ProfileB() {
  const favs = favorites();
  const numbers = stats();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 lg:grid lg:grid-cols-[20rem_1fr] lg:gap-10 lg:px-8 lg:pt-8">
      <header className="lg:sticky lg:top-8 lg:self-start">
        <div className="flex items-center gap-4 pr-14 lg:pr-0">
          <Avatar initials={profile.initials} className="size-20 text-2xl" />
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight font-semibold">{profile.name}</h1>
            <p className="text-sm text-ink-muted">@{profile.username}</p>
          </div>
        </div>
        <p className="mt-3">{profileText.bio}</p>
        <Stats className="mt-4 rounded-card bg-surface p-4" />
        <section aria-labelledby="jeito-b" className="mt-3 rounded-card bg-glow p-4 text-on-glow">
          <h2 id="jeito-b" className="font-semibold">
            {profileText.travelerTitle}
          </h2>
          <p className="mt-1 text-sm">
            {numbers.travelPercent === 0
              ? strings.profile.travelShareNone(numbers.homeCity)
              : profileText.travelShare(numbers.travelPercent)}
          </p>
        </section>
      </header>

      <div className="mt-6 lg:mt-0">
        <section aria-labelledby="favoritos-b">
          <h2 id="favoritos-b" className="text-sm font-semibold text-ink-muted">
            {profileText.favorites}
          </h2>
          <ul className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {favs.map((place) => (
              <li key={place.id}>
                <PhotoTile place={place} />
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-6">
          <Tabs
            label={profileText.tabsLabel}
            tabs={[
              { id: "diario", label: profileText.tabs.diary, content: <DiaryGrid /> },
              { id: "listas", label: profileText.tabs.lists, content: <ListsTab /> },
              { id: "quero-ir", label: profileText.tabs.wantToGo, content: <WantToGoTab /> },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

/** Foto com o nome por cima, num degradê da cor do fundo: legível nos dois temas. */
function PhotoTile({ place }: { place: ProtoPlace }) {
  return (
    <div className="relative overflow-hidden rounded-card">
      <PlacePhoto
        photo={place.photo}
        category={place.category}
        name={place.name}
        decorative
        sizes="(min-width: 1024px) 240px, 50vw"
        className="aspect-square w-full"
        iconClassName="size-10"
      />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-linear-to-t from-canvas via-canvas/80 to-transparent p-3 pt-10">
        <p className="line-clamp-2 text-sm leading-tight font-semibold">{place.name}</p>
        <RatingPill rating={place.rating} />
      </div>
    </div>
  );
}

function DiaryGrid() {
  return (
    <ul className="grid grid-cols-3 gap-1 lg:grid-cols-5 lg:gap-2">
      {diary().map(({ visit, place, photo }) => (
        <li key={visit.id} className="relative">
          <PlacePhoto
            photo={photo}
            category={place.category}
            name={place.name}
            decorative
            sizes="(min-width: 1024px) 180px, 33vw"
            className="aspect-square w-full rounded-xl"
            iconClassName="size-7"
          />
          <span className="absolute bottom-1.5 left-1.5 rounded-control bg-accent px-1.5 text-xs leading-5 font-semibold text-on-accent">
            <span className="sr-only">
              {place.name}, {formatVisitDate(visit.visitedOn)}, {strings.ratingLabel}{" "}
            </span>
            {formatRating(visit.rating)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Partes das duas versões ---------- */

function Stats({ className = "" }: { className?: string }) {
  const numbers = stats();
  const items = [
    { label: strings.profile.places, value: numbers.places },
    { label: strings.profile.visits, value: numbers.visits },
    { label: strings.profile.cities, value: numbers.cities },
  ];
  return (
    <dl className={`grid grid-cols-3 gap-2 text-center ${className}`}>
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse">
          <dt className="text-xs text-ink-muted">{item.label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ListsTab() {
  const items = wantToGo();
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 rounded-card bg-surface p-4">
        <div className="grid size-14 shrink-0 grid-cols-2 gap-0.5 overflow-hidden rounded-xl">
          {items.slice(0, 4).map(({ item, place, photo }) => (
            <PlacePhoto
              key={item.id}
              photo={photo}
              category={place.category}
              name={place.name}
              thumb
              decorative
              sizes="28px"
              className="size-full"
              iconClassName="size-3"
            />
          ))}
        </div>
        <div>
          <p className="font-semibold">{strings.wantToGo.title}</p>
          <p className="text-sm text-ink-muted">{strings.map.places(items.length)}</p>
        </div>
      </div>
      <p className="text-sm text-ink-muted">{profileText.listsSoon}</p>
    </div>
  );
}

function WantToGoTab() {
  return (
    <div>
      <p className="text-sm text-ink-muted">{profileText.wantToGoPrivate}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {wantToGo().map(({ item, place, photo }) => (
          <li key={item.id} className="flex items-center gap-3 rounded-card bg-surface p-3">
            <PlacePhoto
              photo={photo}
              category={place.category}
              name={place.name}
              thumb
              decorative
              sizes="48px"
              className="size-12 shrink-0 rounded-xl"
              iconClassName="size-5"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{place.name}</p>
              <p className="text-sm text-ink-muted">{categoryLabel(place.category)}</p>
              {item.sourceUrl ? (
                <p className="text-sm text-ink-muted">{strings.wantToGo.seenOn(formatSourceHost(item.sourceUrl))}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Carregamento ---------- */

function ProfileSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto max-w-6xl lg:grid lg:grid-cols-[22rem_1fr] lg:gap-10 lg:px-8 lg:pt-8">
      <h1 className="sr-only">{text.loading}</h1>
      <div className="flex flex-col items-center">
        <Bone className="h-44 w-full lg:h-40 lg:rounded-card" />
        <Bone className="-mt-12 size-24 rounded-full border-4 border-canvas" />
        <Bone className="mt-4 h-6 w-40 rounded-control" />
        <Bone className="mt-2 h-4 w-24 rounded-control" />
        <Bone className="mt-4 h-4 w-64 rounded-control" />
        <Bone className="mt-2 h-4 w-52 rounded-control" />
        <div className="mt-5 grid w-full max-w-xs grid-cols-3 gap-4">
          {[0, 1, 2].map((item) => (
            <Bone key={item} className="h-12 rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="px-4 pt-6 lg:px-0 lg:pt-0">
        <Bone className="h-4 w-20 rounded-control" />
        <div className="mt-2 grid grid-cols-4 gap-2 lg:gap-4">
          {[0, 1, 2, 3].map((item) => (
            <Bone key={item} className="aspect-[3/4] rounded-2xl" />
          ))}
        </div>
        <Bone className="mt-6 h-[3.25rem] rounded-control" />
        <div className="mt-4 flex flex-col gap-2">
          {[0, 1, 2, 3].map((item) => (
            <Bone key={item} className="h-[4.5rem] rounded-card" />
          ))}
        </div>
      </div>
    </div>
  );
}

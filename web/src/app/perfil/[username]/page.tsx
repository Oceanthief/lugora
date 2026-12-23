import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { Diary } from "@/components/diary";
import { FavoritesRow } from "@/components/favorites-row";
import { FollowButton } from "@/components/follow-button";
import { ModerationMenu } from "@/components/moderation-menu";
import { ProfileHeader } from "@/components/profile-header";
import { PublicMap } from "@/components/public-map";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { strings } from "@/content/pt-BR";
import { countryName } from "@/lib/country-name";
import { groupByCountry } from "@/lib/map-levels";
import { coverPhoto, favoriteSlots, groupByMonth } from "@/lib/profile-visual";
import { summarizePublicCities, summarizePublicCountries, usernameFromRoute } from "@/lib/public-profile";
import { describeTravel } from "@/lib/stats";
import { getBio, getDiary, getFavorites, getMaxFavorites } from "@/lib/supabase/diary";
import { getFollowCounts, getFollowState, getIsPrivate } from "@/lib/supabase/follows";
import { hasProfile } from "@/lib/supabase/profile";
import { getProfileAxisMinVisits, getPublicProfile, getPublicProfileMap } from "@/lib/supabase/public-profile";
import { getCurrentUser } from "@/lib/supabase/session";
import { getMapLevels } from "@/lib/supabase/visits";

const text = strings.publicProfile;
const mapText = strings.map;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

type Params = Promise<{ username: string }>;

export const metadata: Metadata = { title: strings.profile.title };

/**
 * O perfil de outra pessoa (Fatia 8, Entregas 2 e 3; seção 9.3): capa, favoritos, números, jeito de
 * viajar, mapa de cidades e Diário, tudo só com as visitas que quem vê pode ver. Os números e o mapa
 * vêm prontos do banco; o Diário, os favoritos e as fotos passam pelo RLS (ADR 0019). Para a própria
 * dona, é o "ver como os outros veem".
 */
export default function PublicProfilePage({ params }: { params: Params }) {
  return (
    // No computador, o topo vira uma coluna fixa à esquerda (identidade.md, "Perfil").
    <section className="mx-auto max-w-md px-4 py-6 lg:max-w-5xl">
      {/* O @ do endereço e a sessão vêm do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <PublicProfileContent params={params} />
      </Suspense>
    </section>
  );
}

async function PublicProfileContent({ params }: { params: Params }) {
  const username = usernameFromRoute((await params).username);
  if (!username) notFound();

  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  const [profile, mapCities, levels, minVisits] = await Promise.all([
    getPublicProfile(username),
    getPublicProfileMap(username),
    getMapLevels(),
    getProfileAxisMinVisits(),
  ]);
  if (!profile) notFound();

  const isOwn = profile.userId === user.id;
  // O que passa pelo RLS: só as visitas, as fotos e os favoritos que quem vê pode ver. Para a própria
  // dona, o RLS entregaria tudo; aqui ela vê o que uma desconhecida veria.
  const [diary, favorites, maxFavorites, bio, followCounts, followState, isPrivate] = await Promise.all([
    getDiary(profile.userId, profile.username, { asOthersSee: isOwn }),
    getFavorites(profile.userId),
    getMaxFavorites(),
    getBio(profile.userId),
    getFollowCounts(profile.username),
    isOwn ? Promise.resolve("none" as const) : getFollowState(user.id, profile.userId),
    getIsPrivate(profile.userId),
  ]);
  const slots = favoriteSlots(favorites, diary);
  const cover = coverPhoto(slots);

  const homeCityLabel = profile.homeCity
    ? profile.homeCity.state
      ? `${profile.homeCity.name}, ${profile.homeCity.state}`
      : profile.homeCity.name
    : null;

  // Os nomes dos países saem daqui, do servidor: o navegador pode ter outra versão da lista de nomes.
  const countryNames = Object.fromEntries(mapCities.map((city) => [city.countryCode, countryName(city.countryCode, city.countryName)]));
  const cities = summarizePublicCities(mapCities, levels.city);
  const countries = summarizePublicCountries(mapCities, countryNames, levels.country);
  const groups = groupByCountry(countries, cities, [], countryNames);

  const numbers = [
    { label: text.countries, value: profile.countries },
    { label: text.cities, value: profile.cities },
    { label: text.places, value: profile.places },
    { label: text.visits, value: profile.visits },
  ];
  const travel = describeTravel({ visits: profile.visits, travelVisits: profile.travelVisits }, minVisits);
  const photoAlt = (place: string) => text.photoAlt(profile.name, place);

  return (
    <div className="lg:grid lg:grid-cols-[20rem_1fr] lg:items-start lg:gap-8">
      <div className="lg:sticky lg:top-6">
        {isOwn ? (
          <div role="note" className="mb-4 rounded-card bg-glow p-4 text-on-glow">
            <p className="font-semibold">{text.ownBanner}</p>
            <p className="mt-1 text-sm">{text.ownBannerText}</p>
            <Link href="/perfil" className={`mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline ${focusRing}`}>
              {text.backToOwn}
            </Link>
          </div>
        ) : null}

        <ProfileHeader
          name={profile.name}
          username={profile.username}
          bio={bio}
          // A cidade de residência só aparece se a dona ligou "mostrar minha cidade" (seção 9.3).
          homeCity={homeCityLabel ? text.homeCity(homeCityLabel) : null}
          cover={cover}
          coverAlt={text.coverAlt(profile.name, slots[0]?.placeName ?? "")}
          numbers={numbers}
          numbersLabel={text.statsLabel(profile.name)}
        />
        <p className="mt-2 text-sm text-ink-muted">{text.statsNote}</p>

        {/* Seguir (seção 7.13): os números são públicos; o botão, só no perfil de outra pessoa. */}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
          <span>{text.followingCount(followCounts.following)}</span>
          <span>{text.followersCount(followCounts.followers)}</span>
          {isPrivate ? <span className="font-medium text-ink-muted">{text.privateTag}</span> : null}
        </p>
        {isOwn ? null : (
          <div className="mt-3 flex items-start gap-2">
            <div className="min-w-0 flex-1">
              {/* A chave com as duas pessoas faz outra conta, no mesmo aparelho, começar do zero. */}
              <FollowButton
                key={`${user.id}:${profile.userId}`}
                userId={user.id}
                targetUserId={profile.userId}
                targetName={profile.name}
                isPrivate={isPrivate}
                initialState={followState}
              />
            </div>
            {/* Denunciar e bloquear, em qualquer perfil (seção 7.13). */}
            <ModerationMenu
              key={`moderation:${user.id}:${profile.userId}`}
              userId={user.id}
              person={{ id: profile.userId, name: profile.name }}
              items={[{ target: "profile", id: profile.userId, label: strings.moderation.reportProfile }]}
            />
          </div>
        )}

        <div className="mt-3 rounded-card bg-surface p-4">
          <h2 className="font-semibold">{text.travelerTitle(profile.name)}</h2>
          <p className="mt-1 text-sm">
            {travel.kind === "locked"
              ? text.travelShareLocked(minVisits)
              : travel.kind === "none"
                ? text.travelShareNone
                : travel.kind === "underOne"
                  ? text.travelShareUnderOne
                  : text.travelShare(travel.percent)}
          </p>
        </div>
      </div>

      <div>
        <FavoritesRow slots={slots} max={maxFavorites} title={text.favoritesTitle} photoAlt={photoAlt} />

        <section aria-labelledby="public-map" className="mt-6">
          <h2 id="public-map" className="text-lg font-semibold">
            {text.mapTitle}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{text.mapText}</p>
          {cities.length === 0 ? (
            <p className="mt-3 rounded-card bg-surface p-4 text-sm text-ink-muted">{text.mapEmpty}</p>
          ) : (
            <>
              <PublicMap cities={cities} countries={countries} levels={levels.city} countryLevels={levels.country} />
              {/* A alternativa em lista (seção 13): as mesmas cidades, por país. */}
              <h3 className="mt-4 font-semibold">{text.mapAlternative}</h3>
              <ul className="mt-2 flex flex-col gap-2">
                {groups.map((group) => (
                  <li key={group.code} className="rounded-card bg-surface p-4">
                    <p className="font-semibold">{group.name}</p>
                    {group.country === null ? <p className="text-sm text-ink-muted">{mapText.disputedNote}</p> : null}
                    <ul className="mt-1 flex flex-col">
                      {group.cities.map((city) => (
                        <li key={city.id} className="flex justify-between gap-3 text-sm">
                          <span>{city.state ? `${city.name}, ${city.state}` : city.name}</span>
                          <span className="text-ink-muted">{mapText.places(city.places)}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <Diary
          months={groupByMonth(diary)}
          monthNames={strings.months}
          title={text.diaryTitle}
          emptyText={text.diaryEmpty}
          badgeLabel={text.firstBadge}
          photoAlt={photoAlt}
        />
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Diary } from "@/components/diary";
import { FavoritesRow } from "@/components/favorites-row";
import { PlaceSummary } from "@/components/place-summary";
import { ProfileHeader } from "@/components/profile-header";
import { ProfileTabs } from "@/components/profile-tabs";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { SignOutButton } from "@/components/sign-out-button";
import { strings } from "@/content/pt-BR";
import { countPlacesToComplete } from "@/lib/complete-later";
import { formatVisitDate } from "@/lib/format";
import { coverPhoto, favoriteSlots, groupByMonth } from "@/lib/profile-visual";
import { computeProfileStats, describeTravel, type TravelSummary } from "@/lib/stats";
import { getPlacesToComplete } from "@/lib/supabase/complete-later";
import { getBio, getDiary, getFavorites, getMaxFavorites } from "@/lib/supabase/diary";
import { getFollowCounts, getPendingRequestCount } from "@/lib/supabase/follows";
import { getMyMarkedCities } from "@/lib/supabase/marked-cities";
import { getMyProfile } from "@/lib/supabase/profile";
import { getProfileAxisMinVisits } from "@/lib/supabase/public-profile";
import { getCurrentUser } from "@/lib/supabase/session";
import { getMyVisitedPlaces } from "@/lib/supabase/visits";
import { getMyWantToGo } from "@/lib/supabase/want-to-go";

const text = strings.profile;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const secondaryLink = `flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-center text-sm font-semibold ${focusRing}`;

export const metadata: Metadata = { title: text.title };

type SearchParams = Promise<{ aba?: string | string[] }>;

export default function ProfilePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    // No computador, o topo vira uma coluna fixa à esquerda (identidade.md, "Perfil").
    <section className="mx-auto max-w-md px-4 py-6 lg:max-w-5xl">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <ProfileContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function ProfileContent({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;

  const profile = await getMyProfile(user.id);
  if (!profile) redirect("/cadastro");

  const { aba } = await searchParams;
  const tab = aba === "quero-ir" ? "quero-ir" : "diario";

  const homeCity = profile.homeCity;
  const homeCityLabel = homeCity
    ? homeCity.state
      ? `${homeCity.name}, ${homeCity.state}`
      : homeCity.name
    : undefined;

  // Só as visitas da própria pessoa: é ela quem está vendo, então todas contam,
  // inclusive as "só eu" e as que ainda não apareceram para os outros (seção 9.3).
  // As cidades marcadas em "Já estive" também são só dela.
  const [places, markedCities, minVisits, diary, favorites, maxFavorites, bio, wantToGo, followCounts, pendingRequests] =
    await Promise.all([
      getMyVisitedPlaces(),
      getMyMarkedCities(),
      getProfileAxisMinVisits(),
      getDiary(user.id, profile.username),
      getFavorites(user.id),
      getMaxFavorites(),
      getBio(user.id),
      getMyWantToGo(),
      getFollowCounts(profile.username),
      getPendingRequestCount(user.id),
    ]);
  const stats = computeProfileStats(places, markedCities);
  // "Completar depois" (seção 7.1): os lugares sem nenhuma foto.
  const toComplete = countPlacesToComplete(await getPlacesToComplete(user.id, places));
  const slots = favoriteSlots(favorites, diary);
  const cover = coverPhoto(slots);

  const numbers = [
    { label: text.countries, value: stats.countryCodes.length },
    { label: text.cities, value: stats.cityIds.length },
    { label: text.places, value: stats.places },
    { label: text.visits, value: stats.visits },
  ];

  return (
    <div className="lg:grid lg:grid-cols-[20rem_1fr] lg:items-start lg:gap-8">
      <div className="lg:sticky lg:top-6">
        <ProfileHeader
          name={profile.name}
          username={profile.username}
          bio={bio}
          // A cidade de residência é privada (seção 9.3): aparece só no próprio perfil, com o aviso.
          homeCity={homeCityLabel ? text.homeCity(homeCityLabel) : null}
          cover={cover}
          coverAlt={text.coverAlt(slots[0]?.placeName ?? "")}
          numbers={numbers}
          numbersLabel={text.statsLabel}
        >
          {/* Seguir (seção 7.13): os números são públicos; as listas, só suas. */}
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link href="/perfil/seguindo" className={`inline-flex min-h-11 items-center font-semibold underline ${focusRing}`}>
              {text.followingCount(followCounts.following)}
            </Link>
            <Link href="/perfil/seguidores" className={`inline-flex min-h-11 items-center font-semibold underline ${focusRing}`}>
              {text.followersCount(followCounts.followers)}
            </Link>
            {pendingRequests > 0 ? (
              <Link
                href="/perfil/seguidores"
                className={`inline-flex min-h-11 items-center rounded-control bg-glow px-3 font-semibold text-on-glow ${focusRing}`}
              >
                {text.pendingRequests(pendingRequests)}
              </Link>
            ) : null}
          </p>
          {/* O nome, a privacidade, os consentimentos, exportar os dados e excluir a conta. */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link href="/configuracoes" className={secondaryLink}>
              {text.settingsLink}
            </Link>
            {/* A visão pública do próprio perfil (seção 9.3): só o que os outros podem ver. */}
            <Link href={`/perfil/${profile.username}`} className={secondaryLink}>
              {text.viewAsOthers}
            </Link>
          </div>
        </ProfileHeader>

        <div className="mt-3 rounded-card bg-glow p-4 text-on-glow">
          <h2 className="font-semibold">{text.travelerTitle}</h2>
          <p className="mt-1">{travelText(describeTravel(stats, minVisits), minVisits, homeCity?.name)}</p>
        </div>

        <div className="mt-3 rounded-card bg-surface p-4">
          <h2 className="font-semibold">{text.markedTitle}</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {markedCities.length > 0 ? text.markedCount(markedCities.length) : text.markedEmpty}
          </p>
          <Link href="/perfil/ja-estive" className={`mt-3 ${secondaryLink}`}>
            {markedCities.length > 0 ? text.markedEdit : text.markedAdd}
          </Link>
        </div>

        {places.length > 0 ? (
          <div className="mt-3 rounded-card bg-surface p-4">
            <h2 className="font-semibold">{text.completeTitle}</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {toComplete > 0 ? text.completeCount(toComplete) : text.completeNone}
            </p>
            {toComplete > 0 ? (
              <Link href="/perfil/completar" className={`mt-3 ${secondaryLink}`}>
                {text.completeAction}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      <div>
        {places.length > 0 || slots.length > 0 ? (
          <FavoritesRow
            slots={slots}
            max={maxFavorites}
            title={text.favoritesTitle}
            edit={{ href: "/perfil/favoritos", label: slots.length > 0 ? text.editFavorites : text.chooseFavorites }}
            emptyText={text.favoritesEmpty(maxFavorites)}
            photoAlt={strings.map.photo.alt}
          />
        ) : null}

        {/* A aba Quero ir só existe no próprio perfil, porque a lista é privada (seção 7.14). */}
        <ProfileTabs
          label={text.tabsLabel}
          tabs={[
            { href: "/perfil", label: text.tabDiary, active: tab === "diario" },
            { href: "/perfil?aba=quero-ir", label: text.tabWantToGo, active: tab === "quero-ir" },
          ]}
        />
        {tab === "diario" ? (
          <Diary
            months={groupByMonth(diary)}
            monthNames={strings.months}
            title={text.tabDiary}
            emptyText={text.diaryEmpty}
            badgeLabel={text.firstBadge}
            photoAlt={strings.map.photo.alt}
          />
        ) : (
          <section aria-labelledby="want-to-go-title" className="mt-6">
            <h2 id="want-to-go-title" className="text-lg font-semibold">
              {text.tabWantToGo}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {wantToGo.length > 0 ? text.wantToGoCount(wantToGo.length) : text.wantToGoEmpty}
            </p>
            {wantToGo.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-2">
                {wantToGo.map((entry) => (
                  <li key={entry.id} className="rounded-card bg-surface p-3">
                    <PlaceSummary place={entry.place} city={{ name: entry.cityName }} />
                    <p className="mt-1 text-sm text-ink-muted">{text.wantToGoAddedOn(formatVisitDate(entry.addedOn))}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            <Link href="/quero-ir" className={`mt-3 ${secondaryLink}`}>
              {text.wantToGoOpen}
            </Link>
          </section>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 lg:col-span-2">
        <div className="min-w-0">
          <p className="text-sm break-words text-ink-muted">{text.signedInAs(user.email)}</p>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm">
            <Link href="/privacidade" className="font-semibold underline">
              {text.privacyLink}
            </Link>
            <Link href="/termos" className="font-semibold underline">
              {text.termsLink}
            </Link>
            <Link href="/sobre" className="font-semibold underline">
              {text.aboutLink}
            </Link>
          </p>
        </div>
        <SignOutButton
          label={text.signOut}
          className={`min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
        />
      </div>
    </div>
  );
}

function travelText(summary: TravelSummary, minVisits: number, homeCityName = "sua cidade"): string {
  switch (summary.kind) {
    case "locked":
      return text.travelShareLocked(summary.missing, minVisits);
    case "none":
      return text.travelShareNone(homeCityName);
    case "underOne":
      return text.travelShareUnderOne;
    case "share":
      return text.travelShare(summary.percent);
  }
}

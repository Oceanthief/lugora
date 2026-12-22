import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SignInPrompt } from "@/components/sign-in-prompt";
import { SignOutButton } from "@/components/sign-out-button";
import { strings } from "@/content/pt-BR";
import { countPlacesToComplete } from "@/lib/complete-later";
import { computeProfileStats, describeTravel, type TravelSummary } from "@/lib/stats";
import { getPlacesToComplete } from "@/lib/supabase/complete-later";
import { getMyMarkedCities } from "@/lib/supabase/marked-cities";
import { getMyProfile } from "@/lib/supabase/profile";
import { getProfileAxisMinVisits } from "@/lib/supabase/public-profile";
import { getCurrentUser } from "@/lib/supabase/session";
import { getMyVisitedPlaces } from "@/lib/supabase/visits";

const text = strings.profile;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const metadata: Metadata = { title: text.title };

export default function ProfilePage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <ProfileContent />
      </Suspense>
    </section>
  );
}

async function ProfileContent() {
  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;

  const profile = await getMyProfile(user.id);
  if (!profile) redirect("/cadastro");

  const homeCity = profile.homeCity;
  const homeCityLabel = homeCity
    ? homeCity.state
      ? `${homeCity.name}, ${homeCity.state}`
      : homeCity.name
    : undefined;

  // Só as visitas da própria pessoa: é ela quem está vendo, então todas contam,
  // inclusive as "só eu" e as que ainda não apareceram para os outros (seção 9.3).
  // As cidades marcadas em "Já estive" também são só dela.
  const [places, markedCities, minVisits] = await Promise.all([getMyVisitedPlaces(), getMyMarkedCities(), getProfileAxisMinVisits()]);
  const stats = computeProfileStats(places, markedCities);
  // "Completar depois" (seção 7.1): os lugares sem nenhuma foto.
  const toComplete = countPlacesToComplete(await getPlacesToComplete(user.id, places));

  const numbers = [
    { label: text.countries, value: stats.countryCodes.length },
    { label: text.cities, value: stats.cityIds.length },
    { label: text.places, value: stats.places },
    { label: text.visits, value: stats.visits },
  ];

  return (
    <>
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent text-2xl font-semibold text-on-accent"
        >
          {profile.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold">{profile.name}</h1>
          <p className="text-ink-muted">@{profile.username}</p>
          {homeCityLabel ? (
            // A cidade de residência é privada (seção 9.3): aparece só no
            // próprio perfil, com o aviso.
            <p className="text-sm text-ink-muted">{text.homeCity(homeCityLabel)}</p>
          ) : null}
        </div>
      </div>
      {/* O nome, a privacidade, os consentimentos, exportar os dados e excluir a conta. */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link
          href="/configuracoes"
          className={`flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-center text-sm font-semibold ${focusRing}`}
        >
          {text.settingsLink}
        </Link>
        {/* A visão pública do próprio perfil (seção 9.3): só o que os outros podem ver. */}
        <Link
          href={`/perfil/${profile.username}`}
          className={`flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-center text-sm font-semibold ${focusRing}`}
        >
          {text.viewAsOthers}
        </Link>
      </div>

      <h2 className="sr-only">{text.statsLabel}</h2>
      <dl className="mt-6 grid grid-cols-2 gap-3">
        {numbers.map(({ label, value }) => (
          <div key={label} className="rounded-card bg-surface p-4">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="text-3xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 rounded-card bg-surface p-4">
        <h2 className="font-semibold">{text.markedTitle}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {markedCities.length > 0 ? text.markedCount(markedCities.length) : text.markedEmpty}
        </p>
        <Link
          href="/perfil/ja-estive"
          className={`mt-3 flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
        >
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
            <Link
              href="/perfil/completar"
              className={`mt-3 flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
            >
              {text.completeAction}
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3 rounded-card bg-glow p-4 text-on-glow">
        <h2 className="font-semibold">{text.travelerTitle}</h2>
        <p className="mt-1">{travelText(describeTravel(stats, minVisits), minVisits, homeCity?.name)}</p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="min-w-0">
          <p className="text-sm break-words text-ink-muted">{text.signedInAs(user.email)}</p>
          <Link href="/privacidade" className="mt-1 inline-block text-sm font-semibold underline">
            {text.privacyLink}
          </Link>
        </div>
        <SignOutButton
          label={text.signOut}
          className={`min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
        />
      </div>
    </>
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

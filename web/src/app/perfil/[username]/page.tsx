import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { PublicMap } from "@/components/public-map";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { strings } from "@/content/pt-BR";
import { countryName } from "@/lib/country-name";
import { groupByCountry } from "@/lib/map-levels";
import { summarizePublicCities, summarizePublicCountries, usernameFromRoute } from "@/lib/public-profile";
import { describeTravel } from "@/lib/stats";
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
 * O perfil de outra pessoa (Fatia 8, Entrega 2; seção 9.3): números, jeito de viajar e um mapa de
 * cidades e países, tudo calculado pelo banco só com as visitas que quem vê pode ver. Para a própria
 * dona, é o "ver como os outros veem".
 */
export default function PublicProfilePage({ params }: { params: Params }) {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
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

  return (
    <>
      {isOwn ? (
        <div role="note" className="mb-4 rounded-card bg-glow p-4 text-on-glow">
          <p className="font-semibold">{text.ownBanner}</p>
          <p className="mt-1 text-sm">{text.ownBannerText}</p>
          <Link href="/perfil" className={`mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline ${focusRing}`}>
            {text.backToOwn}
          </Link>
        </div>
      ) : null}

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
          {/* A cidade de residência só aparece se a dona ligou "mostrar minha cidade" (seção 9.3). */}
          {homeCityLabel ? <p className="text-sm text-ink-muted">{text.homeCity(homeCityLabel)}</p> : null}
        </div>
      </div>

      <h2 className="sr-only">{text.statsLabel(profile.name)}</h2>
      <dl className="mt-6 grid grid-cols-2 gap-3">
        {numbers.map(({ label, value }) => (
          <div key={label} className="rounded-card bg-surface p-4">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="text-3xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-ink-muted">{text.statsNote}</p>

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

      <section aria-labelledby="public-map" className="mt-6">
        <h2 id="public-map" className="font-semibold">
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
    </>
  );
}

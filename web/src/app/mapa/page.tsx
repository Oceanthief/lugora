import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { MapView } from "@/components/map-view";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { TrackMapViewed } from "@/components/track-map-viewed";
import { strings } from "@/content/pt-BR";
import { countryName } from "@/lib/country-name";
import { getHomeCityId, getMyMarkedCities } from "@/lib/supabase/marked-cities";
import { hasProfile } from "@/lib/supabase/profile";
import { getCurrentUser } from "@/lib/supabase/session";
import { getMapLevels, getMyVisitedPlaces, getOpenTrip } from "@/lib/supabase/visits";

const text = strings.map;

export const metadata: Metadata = { title: text.title };

export default function MapPage() {
  return (
    // Ocupa a tela inteira, por baixo da barra que flutua (direção C). "isolate" faz a ordem de
    // empilhamento do mapa, da lista e dos cartões valer só aqui dentro: a barra fica sempre por cima.
    <section className="absolute inset-0 isolate">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="p-4 text-ink-muted">{text.loading}</p>}>
        <MapContent />
      </Suspense>
    </section>
  );
}

async function MapContent() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-6">
        <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />
      </div>
    );
  }
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  // O mapa é pessoal: só as visitas e as cidades marcadas de quem está logado (seção 7.4).
  const [places, markedCities, homeCityId, levels, openTrip] = await Promise.all([
    getMyVisitedPlaces(),
    getMyMarkedCities(),
    getHomeCityId(user.id),
    getMapLevels(),
    getOpenTrip(),
  ]);
  // Os nomes dos países saem daqui, do servidor: o navegador pode ter outra versão da lista de nomes.
  const countryNames = Object.fromEntries([
    ...places.map((place) => [place.city.countryCode, countryName(place.city.countryCode, place.city.countryCode)]),
    ...markedCities.map((city) => [city.countryCode, city.countryName]),
  ]);

  return (
    <>
      <h1 className="sr-only">{text.title}</h1>
      <TrackMapViewed key={`track:${user.id}`} userId={user.id} />
      {/* A chave faz outra pessoa começar do zero, sem a aba e a câmera de quem usava o aparelho antes. */}
      <MapView
        key={user.id}
        userId={user.id}
        places={places}
        markedCities={markedCities}
        homeCityId={homeCityId}
        levels={levels.city}
        countryLevels={levels.country}
        countryNames={countryNames}
        openTrip={openTrip}
      />
    </>
  );
}

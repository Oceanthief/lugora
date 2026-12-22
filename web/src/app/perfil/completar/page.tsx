import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { CompletePlace } from "@/components/complete-place";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { strings } from "@/content/pt-BR";
import { getPlacesToComplete } from "@/lib/supabase/complete-later";
import { hasProfile } from "@/lib/supabase/profile";
import { getCurrentUser } from "@/lib/supabase/session";
import { getMyVisitedPlaces, getVisitSettings } from "@/lib/supabase/visits";

const text = strings.completeLater;

export const metadata: Metadata = { title: text.title };

/** "Completar depois" (seção 7.1): os lugares registrados sem foto, por cidade. Só a própria pessoa vê. */
export default function CompleteLaterPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <CompleteLaterContent />
      </Suspense>
    </section>
  );
}

async function CompleteLaterContent() {
  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  const [places, settings] = await Promise.all([getMyVisitedPlaces(), getVisitSettings(user.id)]);
  const groups = await getPlacesToComplete(user.id, places);

  return (
    <>
      <Link href="/perfil" className="inline-flex min-h-11 items-center text-sm font-semibold underline">
        {text.backToProfile}
      </Link>
      <h1 className="mt-1 text-2xl font-semibold">{text.title}</h1>
      <p className="mt-2 text-ink-muted">{groups.length > 0 ? text.intro : text.empty}</p>

      {groups.map((group) => (
        <section key={group.city.id} aria-labelledby={`city-${group.city.id}`} className="mt-6">
          <h2 id={`city-${group.city.id}`} className="text-lg font-semibold">
            {text.cityTitle(group.places.length, group.city.name)}
          </h2>
          <ul className="mt-3 flex flex-col gap-3">
            {group.places.map((place) => (
              // A chave com a pessoa faz outra conta, no mesmo aparelho, começar do zero.
              <CompletePlace
                key={`${user.id}:${place.id}`}
                place={place}
                userId={user.id}
                maxPhotos={settings.maxPhotos}
                maxUploadMb={settings.maxUploadMb}
              />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FavoritesPicker, type PickablePlace } from "@/components/favorites-picker";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { strings } from "@/content/pt-BR";
import { getFavorites, getMaxFavorites } from "@/lib/supabase/diary";
import { hasProfile } from "@/lib/supabase/profile";
import { getCurrentUser } from "@/lib/supabase/session";
import { getMyVisitedPlaces } from "@/lib/supabase/visits";

const text = strings.favorites;

export const metadata: Metadata = { title: text.title };

/** Escolher os favoritos do perfil (identidade.md, "Perfil"), entre os lugares que a pessoa visitou. */
export default function FavoritesPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <FavoritesContent />
      </Suspense>
    </section>
  );
}

async function FavoritesContent() {
  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  const [places, favorites, max] = await Promise.all([getMyVisitedPlaces(), getFavorites(user.id), getMaxFavorites()]);
  const options: PickablePlace[] = [...places]
    .sort((a, b) => b.lastVisitedOn.localeCompare(a.lastVisitedOn) || a.name.localeCompare(b.name))
    .map((place) => ({ id: place.id, name: place.name, category: place.category, cityName: place.city.name, rating: place.rating }));

  return (
    <>
      <Link href="/perfil" className="inline-flex min-h-11 items-center text-sm font-semibold underline">
        {text.backToProfile}
      </Link>
      <h1 className="mt-1 text-2xl font-semibold">{text.title}</h1>
      <p className="mt-2 text-ink-muted">{options.length > 0 ? text.intro(max) : text.empty}</p>
      {options.length > 0 ? (
        // A chave com a pessoa faz outra conta, no mesmo aparelho, começar do zero.
        <FavoritesPicker key={user.id} userId={user.id} places={options} initial={favorites.map((item) => item.placeId)} max={max} />
      ) : null}
    </>
  );
}

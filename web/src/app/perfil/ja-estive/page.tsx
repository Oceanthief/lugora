import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { MarkedCities } from "@/components/marked-cities";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { strings } from "@/content/pt-BR";
import { toSaoPauloDate } from "@/lib/format";
import { getMyMarkedCities } from "@/lib/supabase/marked-cities";
import { hasProfile } from "@/lib/supabase/profile";
import { getCurrentUser } from "@/lib/supabase/session";

const text = strings.markedCities;

export const metadata: Metadata = { title: text.title };

export default function MarkedCitiesPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <MarkedCitiesContent />
      </Suspense>
    </section>
  );
}

async function MarkedCitiesContent() {
  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  const cities = await getMyMarkedCities();

  return (
    <>
      <Link href="/perfil" className="inline-flex min-h-11 items-center text-sm font-semibold underline">
        {text.backToProfile}
      </Link>
      <h1 className="mt-1 text-2xl font-semibold">{text.title}</h1>
      <p className="mt-2 text-ink-muted">{text.intro}</p>
      {/* A chave faz outra pessoa, no mesmo aparelho, começar do zero. */}
      <MarkedCities
        key={user.id}
        userId={user.id}
        cities={cities}
        mode="profile"
        currentYear={Number(toSaoPauloDate(new Date()).slice(0, 4))}
      />
    </>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { MarkedCities } from "@/components/marked-cities";
import { strings } from "@/content/pt-BR";
import { toSaoPauloDate } from "@/lib/format";
import { getMyMarkedCities } from "@/lib/supabase/marked-cities";
import { hasProfile } from "@/lib/supabase/profile";
import { getCurrentUser } from "@/lib/supabase/session";

const text = strings.markedCities;

export const metadata: Metadata = { title: text.signupTitle };

/** O último passo do cadastro, que dá para pular: o mapa já começa com as cidades marcadas. */
export default function SignupMarkedCitiesPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      <h1 className="text-2xl font-semibold">{text.signupTitle}</h1>
      <p className="mt-2 text-ink-muted">{text.signupIntro}</p>
      <Suspense fallback={<p className="mt-6 text-ink-muted">{text.loading}</p>}>
        <SignupMarkedCitiesContent />
      </Suspense>
    </section>
  );
}

async function SignupMarkedCitiesContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  const cities = await getMyMarkedCities();
  // A chave faz outra pessoa, no mesmo aparelho, começar do zero.
  return (
    <MarkedCities
      key={user.id}
      userId={user.id}
      cities={cities}
      mode="signup"
      currentYear={Number(toSaoPauloDate(new Date()).slice(0, 4))}
    />
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FollowerList } from "@/components/follower-list";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { strings } from "@/content/pt-BR";
import { getFollowers } from "@/lib/supabase/follows";
import { hasProfile } from "@/lib/supabase/profile";
import { getCurrentUser } from "@/lib/supabase/session";

const text = strings.follows;

export const metadata: Metadata = { title: text.followersTitle };

/** Quem segue a pessoa e os pedidos para ela responder. Só ela vê (decisão de 23/12/2026). */
export default function FollowersPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <FollowersContent />
      </Suspense>
    </section>
  );
}

async function FollowersContent() {
  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  const entries = await getFollowers(user.id);

  return (
    <>
      <Link href="/perfil" className="inline-flex min-h-11 items-center text-sm font-semibold underline">
        {text.backToProfile}
      </Link>
      <h1 className="mt-1 text-2xl font-semibold">{text.followersTitle}</h1>
      <p className="mt-1 text-ink-muted">{text.onlyYou}</p>
      {/* A chave com a pessoa faz outra conta, no mesmo aparelho, começar do zero. */}
      <FollowerList key={user.id} userId={user.id} entries={entries} />
    </>
  );
}

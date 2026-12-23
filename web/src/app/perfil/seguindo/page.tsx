import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PersonCard } from "@/components/person-card";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { strings } from "@/content/pt-BR";
import { getFollowing } from "@/lib/supabase/follows";
import { hasProfile } from "@/lib/supabase/profile";
import { getCurrentUser } from "@/lib/supabase/session";

const text = strings.follows;

export const metadata: Metadata = { title: text.followingTitle };

/** Quem a pessoa segue, com os pedidos ainda sem resposta. Só ela vê (decisão de 23/12/2026). */
export default function FollowingPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <FollowingContent />
      </Suspense>
    </section>
  );
}

async function FollowingContent() {
  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  const entries = await getFollowing(user.id);

  return (
    <>
      <Link href="/perfil" className="inline-flex min-h-11 items-center text-sm font-semibold underline">
        {text.backToProfile}
      </Link>
      <h1 className="mt-1 text-2xl font-semibold">{text.followingTitle}</h1>
      <p className="mt-1 text-ink-muted">{text.onlyYou}</p>
      {entries.length === 0 ? (
        <p className="mt-4 rounded-card bg-surface p-4 text-ink-muted">{text.followingEmpty}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {entries.map((entry) => (
            <li key={entry.userId}>
              <PersonCard person={entry} tag={entry.status === "pending" ? text.pendingTag : null} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

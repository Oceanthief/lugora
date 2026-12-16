import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ClosedBadge, UnverifiedBadge } from "@/components/place-option";
import { PlaceSummary } from "@/components/place-summary";
import { RemoveFromListButton } from "@/components/remove-from-list-button";
import { ReportPlaceProblem } from "@/components/report-place-problem";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { WantToGoForm } from "@/components/want-to-go-form";
import { strings } from "@/content/pt-BR";
import { formatSourceHost, formatVisitDate } from "@/lib/format";
import { sourceSiteOf } from "@/lib/source-url";
import { hasLocationConsent, hasProfile } from "@/lib/supabase/profile";
import { getCurrentUser } from "@/lib/supabase/session";
import { getMyWantToGo } from "@/lib/supabase/want-to-go";

const text = strings.wantToGo;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const metadata: Metadata = { title: text.title };

export default function WantToGoPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <WantToGoContent />
      </Suspense>
    </section>
  );
}

async function WantToGoContent() {
  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;
  if (!(await hasProfile(user.id))) redirect("/cadastro");

  const [entries, canUseLocation] = await Promise.all([getMyWantToGo(), hasLocationConsent(user.id)]);

  return (
    <>
      <h1 className="text-2xl font-semibold">{text.title}</h1>
      <p className="mt-1 text-ink-muted">{text.subtitle}</p>

      {/* A chave faz outra pessoa no mesmo aparelho começar do zero, sem a busca de quem saiu. */}
      <WantToGoForm key={user.id} userId={user.id} canUseLocation={canUseLocation} />

      <h2 id="list-title" className="mt-8 text-lg font-semibold">
        {text.listTitle}
      </h2>
      {entries.length === 0 ? (
        <p className="mt-3 rounded-card bg-surface p-4 text-ink-muted">{text.empty}</p>
      ) : (
        <ul aria-labelledby="list-title" className="mt-3 flex flex-col gap-3">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-card bg-surface p-4">
              <PlaceSummary place={entry.place} city={{ name: entry.cityName }} />
              {entry.place.isClosed ? <ClosedBadge /> : entry.place.isVerified ? null : <UnverifiedBadge />}
              <div className="mt-3 flex flex-col gap-1 text-sm text-ink-muted">
                {entry.sourceUrl ? <SourceLink url={entry.sourceUrl} /> : null}
                <span>{text.addedOn(formatVisitDate(entry.addedOn))}</span>
              </div>
              <RemoveFromListButton itemId={entry.id} placeName={entry.place.name} userId={user.id} />
              <ReportPlaceProblem
                place={entry.place}
                userId={user.id}
                isClosed={entry.place.isClosed}
                flagged={entry.place.flagged}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * O link "onde eu vi" abre em outra aba, sem dar ao outro site acesso a esta
 * (noopener) nem dizer de onde a pessoa veio (noreferrer). Só vira link o que
 * passa na mesma regra do formulário; o resto aparece como texto.
 */
function SourceLink({ url }: { url: string }) {
  const site = sourceSiteOf(url);
  if (!site) return <span>{text.seenOn(formatSourceHost(url))}</span>;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex min-h-11 items-center self-start font-medium text-ink underline ${focusRing}`}
    >
      {text.seenOn(text.sourceSites[site])}
      <span className="sr-only"> {text.opensInNewTab}</span>
    </a>
  );
}

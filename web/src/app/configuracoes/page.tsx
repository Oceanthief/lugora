import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { BioSettings, ConsentSettings, NameSettings, PrivacySettings } from "@/components/account-settings";
import { BlockedPeople } from "@/components/blocked-people";
import { DeleteAccount } from "@/components/delete-account";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { strings } from "@/content/pt-BR";
import { getBlockedPeople } from "@/lib/supabase/moderation";
import { getCurrentUser } from "@/lib/supabase/session";
import { getAccountSettings } from "@/lib/supabase/settings";

const text = strings.settings;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const metadata: Metadata = { title: text.title };

/**
 * Configurações (seções 7.5 e 9.1): o nome, a privacidade, os consentimentos e os direitos da LGPD,
 * exportar os dados e excluir a conta. Só a própria pessoa vê.
 */
export default function SettingsPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-6">
      {/* A sessão vem dos cookies do pedido; por isso esta parte fica no Suspense. */}
      <Suspense fallback={<p className="text-ink-muted">{text.loading}</p>}>
        <SettingsContent />
      </Suspense>
    </section>
  );
}

async function SettingsContent() {
  const user = await getCurrentUser();
  if (!user) return <SignInPrompt title={text.signedOutTitle} text={text.signedOutText} action={text.signIn} />;

  const [settings, blocked] = await Promise.all([getAccountSettings(user.id), getBlockedPeople()]);
  if (!settings) redirect("/cadastro");

  return (
    <>
      <Link href="/perfil" className="inline-flex min-h-11 items-center text-sm font-semibold underline">
        {text.backToProfile}
      </Link>
      <h1 className="mt-1 text-2xl font-semibold">{text.title}</h1>

      {/* A chave com a pessoa faz outra conta, no mesmo aparelho, começar do zero. */}
      <div key={user.id} className="mt-4 flex flex-col gap-3">
        <NameSettings userId={user.id} name={settings.name} username={settings.username} homeCity={settings.homeCity} />
        <BioSettings userId={user.id} bio={settings.bio} />
        <PrivacySettings
          userId={user.id}
          defaultVisibility={settings.defaultVisibility}
          showHomeCity={settings.showHomeCity}
          isPrivate={settings.isPrivate}
        />
        <ConsentSettings userId={user.id} consents={settings.consents} />
        <BlockedPeople userId={user.id} people={blocked} />

        <section aria-labelledby="settings-data" className="rounded-card bg-surface p-4">
          <h2 id="settings-data" className="font-semibold">
            {text.dataTitle}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{text.exportText}</p>
          {/* Um link comum, e não o do Next: o arquivo vem da rota e o navegador baixa. */}
          <a
            href="/api/meus-dados"
            download
            className={`mt-3 flex min-h-11 items-center justify-center rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`}
          >
            {text.exportAction}
          </a>
        </section>

        <DeleteAccount userId={user.id} username={settings.username} />
      </div>
    </>
  );
}

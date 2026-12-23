import Link from "next/link";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * As abas do perfil (identidade.md, "Perfil"), como links: cada uma é um endereço, então a aba aberta
 * sobrevive a recarregar a página e dá para compartilhar. A aba ativa fica acesa.
 */
export function ProfileTabs({ label, tabs }: { label: string; tabs: readonly { href: string; label: string; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="mt-6">
      <ul className="flex gap-2">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-control px-4 text-sm font-semibold ${focusRing} ${
                tab.active ? "bg-glow text-on-glow" : "border border-line text-ink-muted"
              }`}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

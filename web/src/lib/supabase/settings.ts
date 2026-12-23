import "server-only";

import { currentConsents } from "@/lib/settings";
import type { OptionalPurpose } from "@/lib/signup";
import { isVisibility, type Visibility } from "@/lib/visit-draft";

import { createClient } from "./server";

export type AccountSettings = {
  name: string;
  username: string;
  /** A bio do perfil, opcional. */
  bio: string | null;
  /** A cidade onde a pessoa mora, que não muda depois do cadastro. Só ela vê. */
  homeCity: string | null;
  defaultVisibility: Visibility;
  showHomeCity: boolean;
  /** Perfil privado: seguir exige aprovação (seção 7.13). */
  isPrivate: boolean;
  consents: Record<OptionalPurpose, boolean>;
};

/** As Configurações de quem está logado. O RLS só entrega as linhas da própria pessoa. */
export async function getAccountSettings(userId: string): Promise<AccountSettings | null> {
  const supabase = await createClient();
  const [{ data: profile }, { data: privateData }, { data: consents }] = await Promise.all([
    supabase.from("profiles").select("name, username, bio, is_private").eq("id", userId).maybeSingle(),
    supabase
      .from("profiles_private")
      .select("default_visibility, show_home_city, cities(name, state)")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase.from("consents").select("purpose, granted, created_at").eq("user_id", userId),
  ]);
  if (!profile || !privateData) return null;

  const city = privateData.cities;
  return {
    name: profile.name,
    username: profile.username,
    bio: profile.bio,
    homeCity: city ? (city.state ? `${city.name}, ${city.state}` : city.name) : null,
    defaultVisibility: isVisibility(privateData.default_visibility) ? privateData.default_visibility : "public",
    showHomeCity: privateData.show_home_city,
    isPrivate: profile.is_private,
    consents: currentConsents(consents ?? []),
  };
}

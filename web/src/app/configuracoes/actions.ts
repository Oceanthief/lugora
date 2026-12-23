"use server";

import { refresh } from "next/cache";

import { normalizeBio, validateBio, type BioError } from "@/lib/profile-visual";
import { confirmsUsername, inBatches, STORAGE_REMOVE_BATCH, validateName, type NameError } from "@/lib/settings";
import { normalizeUsername, OPTIONAL_PURPOSES, type OptionalPurpose } from "@/lib/signup";
import { PHOTOS_BUCKET } from "@/lib/supabase/photos";
import { createClient } from "@/lib/supabase/server";
import { signedUpUser } from "@/lib/supabase/signed-up-user";
import { isVisibility } from "@/lib/visit-draft";

/** O que cada ação devolve à tela. A sessão trocada recarrega a página (outra pessoa entrou). */
export type SettingsResult = { ok: true } | { ok: false; failed?: boolean; sessionChanged?: boolean };

/** Mudar o nome do perfil, com as regras do cadastro. O @ e a cidade não mudam (decisão de 15/12/2026). */
export async function updateName(
  name: string,
  screenUserId: string,
): Promise<SettingsResult | { ok: false; error: NameError }> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  const error = validateName(name);
  if (error) return { ok: false, error };

  const supabase = await createClient();
  const { error: dbError, count } = await supabase
    .from("profiles")
    .update({ name: name.trim() }, { count: "exact" })
    .eq("id", session.user.id);
  if (dbError || count !== 1) return { ok: false, failed: true };
  // O perfil e as outras telas, vivas na memória, mostram o nome novo.
  refresh();
  return { ok: true };
}

/** A bio do perfil, opcional: vazia, é apagada. Qualquer pessoa logada lê, como o nome e o @. */
export async function updateBio(bio: string, screenUserId: string): Promise<SettingsResult | { ok: false; error: BioError }> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (typeof bio !== "string") return { ok: false, failed: true };
  const error = validateBio(bio);
  if (error) return { ok: false, error };

  const supabase = await createClient();
  const { error: dbError, count } = await supabase
    .from("profiles")
    .update({ bio: normalizeBio(bio) }, { count: "exact" })
    .eq("id", session.user.id);
  if (dbError || count !== 1) return { ok: false, failed: true };
  refresh();
  return { ok: true };
}

/** A visibilidade das visitas novas (seção 7.5). Lugar sensível nasce "só eu" de todo jeito. */
export async function updateDefaultVisibility(visibility: string, screenUserId: string): Promise<SettingsResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isVisibility(visibility)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("profiles_private")
    .update({ default_visibility: visibility }, { count: "exact" })
    .eq("user_id", session.user.id);
  if (error || count !== 1) return { ok: false, failed: true };
  refresh();
  return { ok: true };
}

/**
 * "Perfil privado" (seção 7.13): quem quiser seguir pede, e a pessoa aceita ou recusa. Ao abrir o
 * perfil de novo, o banco aceita os pedidos que esperavam. As visitas públicas continuam públicas.
 */
export async function updatePrivateProfile(isPrivate: boolean, screenUserId: string): Promise<SettingsResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (typeof isPrivate !== "boolean") return { ok: false, failed: true };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("profiles")
    .update({ is_private: isPrivate }, { count: "exact" })
    .eq("id", session.user.id);
  if (error || count !== 1) return { ok: false, failed: true };
  refresh();
  return { ok: true };
}

/** "Mostrar minha cidade no perfil" (seção 9.3), desligado por padrão. */
export async function updateShowHomeCity(show: boolean, screenUserId: string): Promise<SettingsResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (typeof show !== "boolean") return { ok: false, failed: true };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("profiles_private")
    .update({ show_home_city: show }, { count: "exact" })
    .eq("user_id", session.user.id);
  if (error || count !== 1) return { ok: false, failed: true };
  refresh();
  return { ok: true };
}

/**
 * Dar ou retirar um consentimento opcional (seção 9.1). Sem o de localização, a busca, o "Perto de
 * você" e as sugestões das fotos deixam de usar o GPS: o banco confere a resposta mais recente.
 */
export async function updateConsent(purpose: string, granted: boolean, screenUserId: string): Promise<SettingsResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!OPTIONAL_PURPOSES.includes(purpose as OptionalPurpose) || typeof granted !== "boolean") {
    return { ok: false, failed: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_consent", { p_purpose: purpose, p_granted: granted });
  if (error) return { ok: false, failed: true };
  refresh();
  return { ok: true };
}

export type DeleteAccountResult = SettingsResult | { ok: false; error: "confirmationMismatch" };

/**
 * Excluir a conta (seção 9.1, ADR 0018). Primeiro saem os arquivos de foto, pela API do Storage e
 * com a sessão da pessoa, inclusive algum que tenha ficado sem cadastro. Depois, a função do banco
 * apaga a conta, e tudo o que é dela sai junto. Por fim, os cookies da sessão saem do navegador.
 */
export async function deleteAccount(confirmation: string, screenUserId: string): Promise<DeleteAccountResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };

  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("username").eq("id", session.user.id).maybeSingle();
  if (!profile) return { ok: false, failed: true };
  if (!confirmsUsername(confirmation, profile.username)) return { ok: false, error: "confirmationMismatch" };

  const { data: files, error: listError } = await supabase.rpc("my_photo_files");
  if (listError) return { ok: false, failed: true };
  for (const batch of inBatches(files ?? [], STORAGE_REMOVE_BATCH)) {
    const { error } = await supabase.storage.from(PHOTOS_BUCKET).remove(batch);
    if (error) return { ok: false, failed: true };
  }

  const { error } = await supabase.rpc("delete_my_account", { p_username: normalizeUsername(confirmation) });
  if (error) {
    return error.message === "confirmation_mismatch" ? { ok: false, error: "confirmationMismatch" } : { ok: false, failed: true };
  }

  // A conta já não existe: basta tirar a sessão deste navegador.
  await supabase.auth.signOut({ scope: "local" });
  return { ok: true };
}

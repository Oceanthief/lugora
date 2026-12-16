"use server";

import { refresh } from "next/cache";

import { parseSourceUrl } from "@/lib/source-url";
import { createClient } from "@/lib/supabase/server";
import { signedUpUser } from "@/lib/supabase/signed-up-user";
import { UNIQUE_VIOLATION, wantToGoListId } from "@/lib/supabase/want-to-go";
import { isUuid } from "@/lib/visit-draft";

export type WantToGoError = "placeRequired" | "sourceUrl" | "alreadyListed";

export type AddToWantToGoResult =
  | { ok: true }
  | { ok: false; error?: WantToGoError; failed?: boolean; sessionChanged?: boolean };

/**
 * Salva um lugar no Quero ir, com o link "onde eu vi" opcional (seção 7.14).
 * Toda Server Action recebe qualquer coisa, então tudo é conferido de novo
 * aqui, e o banco confere mais uma vez.
 */
export async function addToWantToGo(
  placeId: unknown,
  sourceUrl: unknown,
  screenUserId: string,
): Promise<AddToWantToGoResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };

  if (!isUuid(placeId)) return { ok: false, error: "placeRequired" };
  const source = parseSourceUrl(sourceUrl);
  if (!source.ok) return { ok: false, error: "sourceUrl" };

  const supabase = await createClient();
  const listId = await wantToGoListId(supabase, session.user.id);
  if (!listId) return { ok: false, failed: true };

  const { error } = await supabase
    .from("list_items")
    .insert({ list_id: listId, place_id: placeId, source_url: source.url });
  if (error?.code === UNIQUE_VIOLATION) return { ok: false, error: "alreadyListed" };
  if (error) return { ok: false, failed: true };

  refresh();
  return { ok: true };
}

export type RemoveFromWantToGoResult = { ok: true } | { ok: false; failed?: boolean; sessionChanged?: boolean };

/** "Tirar da lista". O RLS só deixa apagar item da própria lista. */
export async function removeFromWantToGo(itemId: unknown, screenUserId: string): Promise<RemoveFromWantToGoResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(itemId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { error } = await supabase.from("list_items").delete().eq("id", itemId);
  if (error) return { ok: false, failed: true };

  refresh();
  return { ok: true };
}

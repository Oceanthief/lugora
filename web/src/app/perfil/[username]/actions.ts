"use server";

import { refresh } from "next/cache";

import { isFollowState, type FollowState } from "@/lib/follows";
import { isUuid } from "@/lib/visit-draft";
import { createClient } from "@/lib/supabase/server";
import { signedUpUser } from "@/lib/supabase/signed-up-user";

/** O que seguir e deixar de seguir devolvem: o estado novo, ou o motivo de não ter dado certo. */
export type FollowResult = { ok: true; state: FollowState } | { ok: false; failed?: boolean; sessionChanged?: boolean };

/**
 * Seguir uma pessoa (seção 7.13). O banco decide o status: perfil público aceita na hora; perfil
 * privado vira pedido. Quem segue é sempre a sessão; a API só manda quem seguir.
 */
export async function follow(targetUserId: string, screenUserId: string): Promise<FollowResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(targetUserId) || targetUserId === session.user.id) return { ok: false, failed: true };

  const supabase = await createClient();
  const { data, error } = await supabase.from("follows").insert({ followee_id: targetUserId }).select("status").single();
  if (error || !isFollowState(data.status)) return { ok: false, failed: true };
  refresh();
  return { ok: true, state: data.status };
}

/** Deixar de seguir, ou cancelar o pedido. */
export async function unfollow(targetUserId: string, screenUserId: string): Promise<FollowResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(targetUserId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { error } = await supabase.from("follows").delete().eq("follower_id", session.user.id).eq("followee_id", targetUserId);
  if (error) return { ok: false, failed: true };
  refresh();
  return { ok: true, state: "none" };
}

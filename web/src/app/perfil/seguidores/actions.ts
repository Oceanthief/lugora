"use server";

import { refresh } from "next/cache";

import { isUuid } from "@/lib/visit-draft";
import { createClient } from "@/lib/supabase/server";
import { signedUpUser } from "@/lib/supabase/signed-up-user";

export type FollowerResult = { ok: true } | { ok: false; failed?: boolean; sessionChanged?: boolean };

/** Aceitar um pedido para seguir. Só a pessoa seguida consegue, e só de pendente para aceito. */
export async function acceptFollower(followerId: string, screenUserId: string): Promise<FollowerResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(followerId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("follows")
    .update({ status: "active" }, { count: "exact" })
    .eq("follower_id", followerId)
    .eq("followee_id", session.user.id);
  if (error || count !== 1) return { ok: false, failed: true };
  refresh();
  return { ok: true };
}

/** Recusar um pedido, ou tirar alguém das suas seguidoras. A pessoa não é avisada. */
export async function removeFollower(followerId: string, screenUserId: string): Promise<FollowerResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(followerId)) return { ok: false, failed: true };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("follows")
    .delete({ count: "exact" })
    .eq("follower_id", followerId)
    .eq("followee_id", session.user.id);
  if (error || count !== 1) return { ok: false, failed: true };
  refresh();
  return { ok: true };
}

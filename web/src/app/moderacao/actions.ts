"use server";

import { refresh } from "next/cache";

import {
  isReportReason,
  isReportTarget,
  reportErrorFromDatabase,
  type ReportError,
} from "@/lib/moderation";
import { createClient } from "@/lib/supabase/server";
import { signedUpUser } from "@/lib/supabase/signed-up-user";
import { isUuid } from "@/lib/visit-draft";

export type ModerationResult =
  { ok: true } | { ok: false; failed?: boolean; sessionChanged?: boolean };

/**
 * Bloquear uma pessoa (seção 7.13; decisão de 23/12/2026, em mão dupla). Quem bloqueia é sempre a
 * sessão; o banco desfaz o seguir nos dois sentidos, e a partir daí nenhum dos dois vê o outro.
 */
export async function blockUser(
  targetUserId: string,
  screenUserId: string,
): Promise<ModerationResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(targetUserId) || targetUserId === session.user.id)
    return { ok: false, failed: true };

  const supabase = await createClient();
  const { error } = await supabase
    .from("blocks")
    .insert({ blocked_id: targetUserId });
  // Já bloqueada: o resultado é o mesmo.
  if (error && error.code !== "23505") return { ok: false, failed: true };
  refresh();
  return { ok: true };
}

/** Desbloquear. O seguir desfeito pelo bloqueio não volta sozinho. */
export async function unblockUser(
  targetUserId: string,
  screenUserId: string,
): Promise<ModerationResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isUuid(targetUserId)) return { ok: false, failed: true };

  // Só pelo bloqueado: a política já limita aos próprios bloqueios, e a API não lê blocker_id.
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("blocks")
    .delete({ count: "exact" })
    .eq("blocked_id", targetUserId);
  if (error || count === 0) return { ok: false, failed: true };
  refresh();
  return { ok: true };
}

export type ReportResult = ModerationResult | { ok: false; error: ReportError };

/**
 * Denunciar um perfil, uma visita ou uma foto, com motivo fixo. O banco confere que o alvo existe,
 * que quem denuncia pode vê-lo e que não é conteúdo próprio. Uma denúncia por pessoa e alvo.
 */
export async function reportContent(
  target: string,
  targetId: string,
  reason: string,
  screenUserId: string,
): Promise<ReportResult> {
  const session = await signedUpUser(screenUserId);
  if (!("user" in session)) return { ok: false, ...session };
  if (!isReportTarget(target) || !isUuid(targetId) || !isReportReason(reason))
    return { ok: false, failed: true };

  const supabase = await createClient();
  const { error } = await supabase
    .from("content_reports")
    .insert({ target_type: target, target_id: targetId, reason });
  if (error) return { ok: false, error: reportErrorFromDatabase(error) };
  return { ok: true };
}

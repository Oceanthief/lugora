import "server-only";

import { reportKey, type ReportTarget } from "@/lib/moderation";

import { createClient } from "./server";

export type BlockedPerson = { userId: string; name: string; username: string };

/** Quem a pessoa bloqueou, pelo banco: a política de profiles esconde dela essas pessoas. */
export async function getBlockedPeople(): Promise<BlockedPerson[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_blocked_people");
  if (error)
    throw new Error("Não conseguimos carregar as pessoas bloqueadas.", {
      cause: error,
    });
  return (data ?? []).map((row) => ({
    userId: row.user_id,
    name: row.name,
    username: row.username,
  }));
}

/** Quais destes alvos a pessoa já denunciou, para a tela dizer "você já denunciou". */
export async function getMyReportedKeys(
  targets: readonly { target: ReportTarget; id: string }[],
): Promise<Set<string>> {
  if (targets.length === 0) return new Set();
  const supabase = await createClient();
  const { data } = await supabase
    .from("content_reports")
    .select("target_type, target_id")
    .in(
      "target_id",
      targets.map((item) => item.id),
    );
  const wanted = new Set(
    targets.map((item) => reportKey(item.target, item.id)),
  );
  const keys = new Set<string>();
  for (const row of data ?? []) {
    const key = `${row.target_type}:${row.target_id}`;
    if (wanted.has(key)) keys.add(key);
  }
  return keys;
}

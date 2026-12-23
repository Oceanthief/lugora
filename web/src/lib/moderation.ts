/** Bloquear e denunciar (Fatia 9, Entrega 3; seção 7.13): o que não depende do banco. */

export const REPORT_TARGETS = ["profile", "visit", "photo"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];

/** Motivos fixos, sem texto livre: texto livre precisaria de moderação. */
export const REPORT_REASONS = [
  "spam",
  "offensive",
  "private_info",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export function isReportTarget(value: unknown): value is ReportTarget {
  return (
    typeof value === "string" &&
    (REPORT_TARGETS as readonly string[]).includes(value)
  );
}

export function isReportReason(value: unknown): value is ReportReason {
  return (
    typeof value === "string" &&
    (REPORT_REASONS as readonly string[]).includes(value)
  );
}

/** O erro do banco vira um motivo que a tela entende. */
export type ReportError =
  "alreadyReported" | "ownContent" | "notFound" | "failed";

export function reportErrorFromDatabase(
  error: { code?: string; message?: string } | null,
): ReportError {
  if (!error) return "failed";
  if (error.code === "23505") return "alreadyReported";
  if (error.message === "own_content") return "ownContent";
  if (error.message === "target_not_found") return "notFound";
  return "failed";
}

/** A chave de um alvo, para a tela saber o que já foi denunciado. */
export function reportKey(target: ReportTarget, id: string): string {
  return `${target}:${id}`;
}

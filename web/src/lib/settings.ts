/**
 * Regras das Configurações (Fatia 8), sem rede nem banco: cobertas por settings.test.ts. O banco
 * repete as que importam (o tamanho do nome, o @ digitado para excluir a conta), porque alguém pode
 * chamar a API sem passar pela tela.
 */

import { normalizeUsername, OPTIONAL_PURPOSES, type OptionalPurpose } from "./signup";

// As mesmas regras do cadastro.
export { validateName } from "./signup";
export type NameError = "nameRequired" | "nameTooLong";

/** Para excluir a conta, a pessoa digita o próprio @. Vale com ou sem o @, e sem diferença de maiúsculas. */
export function confirmsUsername(typed: string, username: string): boolean {
  return normalizeUsername(typed) === username;
}

/**
 * A resposta que vale de cada consentimento opcional é a mais recente, a mesma que o banco confere
 * na busca e no "Perto de você". Sem resposta, vale "não".
 */
export function currentConsents(
  rows: readonly { purpose: string; granted: boolean; created_at: string }[],
): Record<OptionalPurpose, boolean> {
  const newestFirst = [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const result = {} as Record<OptionalPurpose, boolean>;
  for (const purpose of OPTIONAL_PURPOSES) {
    result[purpose] = newestFirst.find((row) => row.purpose === purpose)?.granted === true;
  }
  return result;
}

/** O nome do arquivo de "Exportar meus dados", com a data de hoje (AAAA-MM-DD). */
export function exportFileName(today: string): string {
  return `lugora-meus-dados-${today}.json`;
}

/** Os links das fotos no arquivo exportado valem por 24 horas (ADR 0018). */
export const EXPORT_PHOTO_LINK_SECONDS = 24 * 60 * 60;

/** Quantos arquivos a API do Storage apaga por pedido. */
export const STORAGE_REMOVE_BATCH = 100;

export function inBatches<T>(items: readonly T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let start = 0; start < items.length; start += size) batches.push(items.slice(start, start + size));
  return batches;
}

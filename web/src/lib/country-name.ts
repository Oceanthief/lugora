/**
 * O nome do país em português. O nome que vem do banco é o da base de mapas, às vezes comprido
 * ("Estados Unidos da América") ou na língua local; o padrão internacional de nomes resolve quase
 * todos (ADR 0015). Use só no servidor: o navegador pode ter outra versão da lista de nomes.
 */

import { strings } from "../content/pt-BR";

const names = new Intl.DisplayNames("pt-BR", { type: "region", style: "short", fallback: "none" });

const areaNames: Readonly<Record<string, string>> = strings.areaNames;

/** `code` é o código do país no banco; `fallback`, o nome que está lá, para quando não há outro. */
export function countryName(code: string, fallback: string): string {
  if (areaNames[code]) return areaNames[code];
  try {
    return names.of(code) ?? fallback;
  } catch {
    // Código fora do formato de duas letras.
    return fallback;
  }
}

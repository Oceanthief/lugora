/**
 * O nome do país em português. O nome que vem do banco é o da base de mapas, às vezes comprido
 * ("Estados Unidos da América") ou na língua local; o padrão internacional de nomes resolve quase
 * todos (ADR 0015). Use só no servidor: o navegador pode ter outra versão da lista de nomes.
 */

import { strings } from "../content/pt-BR";
import { isDisputedArea } from "./countries";

const names = new Intl.DisplayNames("pt-BR", { type: "region", style: "short", fallback: "none" });

const areaNames: Readonly<Record<string, string>> = strings.areaNames;

/**
 * `code` é o código do país no banco; `fallback`, o nome que está lá, para quando não há outro. A área
 * em disputa ganha o aviso no nome, porque ela não conta como país.
 */
export function countryName(code: string, fallback: string): string {
  const name = areaNames[code] ?? displayName(code) ?? fallback;
  return isDisputedArea(code) ? strings.disputedArea(name) : name;
}

function displayName(code: string): string | undefined {
  try {
    return names.of(code);
  } catch {
    // Código fora do formato de duas letras.
    return undefined;
  }
}

/**
 * Quem conta como país, no mapa e no perfil (Fatia 6, Entrega 3). Sem rede nem banco: coberto por
 * countries.test.ts, que também confere o arquivo dos contornos.
 */

/** Os contornos dos países, gerados pelo pipeline (gerar_mapa_paises.py, ADR 0016). */
export const COUNTRIES_URL = "/paises.geojson";

/**
 * Os códigos X que contam como país: o Kosovo, que o padrão de nomes de país já trata assim, e três
 * territórios que o padrão ISO junta a outros (Santo Eustáquio e Saba, Jan Mayen).
 */
const X_CODES_THAT_COUNT: ReadonlySet<string> = new Set(["XE", "XJ", "XK", "XS"]);

/**
 * Área em disputa, como a Cisjordânia e as Colinas de Golã: o Overture dá a ela um código X. A cidade
 * conta como cidade, mas não como país, e o mapa não pinta a área. Território, como Porto Rico, conta
 * como país à parte. Decisões do Victor em 17/12/2026.
 */
export function isDisputedArea(code: string): boolean {
  return /^X[A-Z]$/.test(code) && !X_CODES_THAT_COUNT.has(code);
}

/**
 * O link "onde eu vi" do Quero ir (seção 7.14): TikTok, Instagram, YouTube ou
 * Google Maps. Sem rede nem banco, para a tela e a Server Action usarem a
 * mesma regra. O banco confere de novo o básico (https, sem espaço, tamanho).
 */

export const SOURCE_URL_MAX_LENGTH = 2048;

export const sourceSites = ["tiktok", "instagram", "youtube", "googleMaps"] as const;

export type SourceSite = (typeof sourceSites)[number];

/**
 * Os endereços aceitos, comparados por inteiro. Comparar só o final deixaria
 * passar imitações como "instagram.com.golpe.net" ou "falsoinstagram.com".
 * É um Map, não um objeto: num objeto, "constructor" também "existiria".
 */
const siteByHost = new Map<string, SourceSite>([
  ["tiktok.com", "tiktok"],
  ["www.tiktok.com", "tiktok"],
  ["m.tiktok.com", "tiktok"],
  ["vm.tiktok.com", "tiktok"],
  ["vt.tiktok.com", "tiktok"],
  ["instagram.com", "instagram"],
  ["www.instagram.com", "instagram"],
  ["m.instagram.com", "instagram"],
  ["youtube.com", "youtube"],
  ["www.youtube.com", "youtube"],
  ["m.youtube.com", "youtube"],
  ["youtu.be", "youtube"],
  ["maps.google.com", "googleMaps"],
  ["maps.app.goo.gl", "googleMaps"],
]);

/** No google.com e no goo.gl, só os endereços do Maps: o resto é busca, e-mail, outro serviço. */
const mapsPathHosts = new Set(["google.com", "www.google.com", "google.com.br", "www.google.com.br", "goo.gl"]);

function isMapsPath(pathname: string): boolean {
  return pathname === "/maps" || pathname.startsWith("/maps/");
}

/** O site de um link, ou null se não for um dos quatro. */
export function sourceSiteOf(value: string): SourceSite | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  // Senha ou porta no link são truques para disfarçar o endereço de verdade.
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "" || url.port !== "") return null;

  const host = url.hostname;
  const site = siteByHost.get(host);
  if (site) return site;
  if (mapsPathHosts.has(host) && isMapsPath(url.pathname)) return "googleMaps";
  return null;
}

export type SourceUrlResult = { ok: true; url: string | null } | { ok: false };

/**
 * Confere o que a pessoa colou. Vazio vale (o link é opcional) e vira null.
 * Devolve o endereço como o navegador o escreve, que é o que fica guardado.
 */
export function parseSourceUrl(input: unknown): SourceUrlResult {
  if (input === null || input === undefined) return { ok: true, url: null };
  if (typeof input !== "string") return { ok: false };

  const trimmed = input.trim();
  if (trimmed === "") return { ok: true, url: null };
  if (sourceSiteOf(trimmed) === null) return { ok: false };

  const url = new URL(trimmed).href;
  return url.length <= SOURCE_URL_MAX_LENGTH ? { ok: true, url } : { ok: false };
}

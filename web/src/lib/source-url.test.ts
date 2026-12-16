import { describe, expect, it } from "vitest";

import { parseSourceUrl, SOURCE_URL_MAX_LENGTH, sourceSiteOf } from "./source-url";

describe("sourceSiteOf", () => {
  it.each([
    ["https://www.tiktok.com/@lugar/video/123", "tiktok"],
    ["https://vm.tiktok.com/ZMabc123/", "tiktok"],
    ["https://www.instagram.com/p/abc123/", "instagram"],
    ["https://instagram.com/reel/abc123", "instagram"],
    ["https://www.youtube.com/watch?v=abc123", "youtube"],
    ["https://m.youtube.com/shorts/abc123", "youtube"],
    ["https://youtu.be/abc123", "youtube"],
    ["https://maps.app.goo.gl/abc123", "googleMaps"],
    ["https://goo.gl/maps/abc123", "googleMaps"],
    ["https://maps.google.com/?q=poleiro", "googleMaps"],
    ["https://www.google.com/maps/place/Poleiro", "googleMaps"],
    ["https://www.google.com.br/maps/place/Poleiro", "googleMaps"],
    ["HTTPS://WWW.INSTAGRAM.COM/p/abc123/", "instagram"],
  ])("reconhece %s", (url, site) => {
    expect(sourceSiteOf(url)).toBe(site);
  });

  it.each([
    // Sem https.
    "http://www.instagram.com/p/abc123/",
    "javascript:alert(1)",
    "data:text/html,oi",
    // Imitações do endereço.
    "https://instagram.com.golpe.net/p/abc123/",
    "https://falsoinstagram.com/p/abc123/",
    "https://www.instagram.com.br/p/abc123/",
    "https://tiktok.com.evil.com/video/1",
    // Senha e porta escondem o endereço de verdade.
    "https://www.instagram.com@golpe.net/p/abc123/",
    "https://usuario:senha@www.instagram.com/p/abc123/",
    "https://www.instagram.com:8443/p/abc123/",
    // Google fora do Maps.
    "https://www.google.com/search?q=poleiro",
    "https://www.google.com/mapsfalso",
    "https://goo.gl/abc123",
    // Outros sites e lixo.
    "https://www.facebook.com/lugar",
    "https://constructor/",
    "vi num cartaz",
    "",
  ])("recusa %s", (url) => {
    expect(sourceSiteOf(url)).toBeNull();
  });
});

describe("parseSourceUrl", () => {
  it("aceita vazio, que vira null: o link é opcional", () => {
    expect(parseSourceUrl("")).toEqual({ ok: true, url: null });
    expect(parseSourceUrl("   ")).toEqual({ ok: true, url: null });
    expect(parseSourceUrl(null)).toEqual({ ok: true, url: null });
    expect(parseSourceUrl(undefined)).toEqual({ ok: true, url: null });
  });

  it("tira os espaços das pontas e guarda o endereço como o navegador escreve", () => {
    expect(parseSourceUrl("  https://WWW.Instagram.com/p/abc123/  ")).toEqual({
      ok: true,
      url: "https://www.instagram.com/p/abc123/",
    });
  });

  it("recusa link de outro site", () => {
    expect(parseSourceUrl("https://www.facebook.com/lugar")).toEqual({ ok: false });
  });

  it("recusa o que não é texto: a Server Action recebe qualquer coisa", () => {
    expect(parseSourceUrl(42)).toEqual({ ok: false });
    expect(parseSourceUrl({ url: "https://youtu.be/abc" })).toEqual({ ok: false });
  });

  it("recusa link maior que o limite do banco", () => {
    const base = "https://www.youtube.com/watch?v=";
    expect(parseSourceUrl(base + "a".repeat(SOURCE_URL_MAX_LENGTH - base.length))).toMatchObject({ ok: true });
    expect(parseSourceUrl(base + "a".repeat(SOURCE_URL_MAX_LENGTH - base.length + 1))).toEqual({ ok: false });
  });

  it("guarda o endereço sem espaço no meio, como o banco exige", () => {
    const result = parseSourceUrl("https://www.google.com/maps/place/Poleiro Bar");
    expect(result).toEqual({ ok: true, url: "https://www.google.com/maps/place/Poleiro%20Bar" });
  });
});

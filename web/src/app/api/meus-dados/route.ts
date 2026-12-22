import { toSaoPauloDate } from "@/lib/format";
import { EXPORT_PHOTO_LINK_SECONDS, exportFileName, inBatches } from "@/lib/settings";
import { PHOTOS_BUCKET } from "@/lib/supabase/photos";
import { hasProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/session";

/**
 * "Exportar meus dados" (seção 9.1, ADR 0018): um arquivo JSON com tudo o que é da pessoa. A função
 * do banco junta os dados de auth.uid(); aqui entram os links das fotos, que valem por 24 horas. As
 * fotos não vão dentro do arquivo porque a Vercel não deixa a resposta passar de 4,5 MB.
 *
 * É uma rota, e não uma Server Action, porque devolve um arquivo para baixar. Só lê: não muda nada.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !(await hasProfile(user.id))) {
    return Response.json({ ok: false }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("export_my_data");
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    return Response.json({ ok: false }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }

  const exported = data as Record<string, unknown>;
  const photos = Array.isArray(exported.photos) ? (exported.photos as { path?: unknown }[]) : [];
  const paths = photos.flatMap((photo) => (typeof photo.path === "string" ? [photo.path] : []));
  const urls = new Map<string, string>();
  for (const batch of inBatches(paths, 100)) {
    const { data: signed } = await supabase.storage.from(PHOTOS_BUCKET).createSignedUrls(batch, EXPORT_PHOTO_LINK_SECONDS);
    for (const item of signed ?? []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }

  const body = {
    ...exported,
    photos_note: "Os links das fotos valem por 24 horas a partir da exportação. Para baixar de novo, exporte outra vez.",
    photos: photos.map((photo) => ({
      ...photo,
      url: typeof photo.path === "string" ? (urls.get(photo.path) ?? null) : null,
    })),
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFileName(toSaoPauloDate(new Date()))}"`,
      "Cache-Control": "no-store",
    },
  });
}

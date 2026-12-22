import "server-only";

import { SIGNED_URL_SECONDS, type StoredPhoto } from "@/lib/photos";

import type { createClient } from "./server";

type Client = Awaited<ReturnType<typeof createClient>>;

export const PHOTOS_BUCKET = "photos";

export type PhotoRow = {
  id: string;
  path: string;
  thumbnail_path: string;
  width: number;
  height: number;
  alt_text: string | null;
};

/**
 * Os links das fotos. A pasta é privada: cada link vale por uma hora e é criado com a sessão de quem
 * pede, então só sai link de foto que essa pessoa pode ver. Uma chamada só para todas as fotos.
 */
export async function withSignedUrls(supabase: Client, rows: readonly PhotoRow[]): Promise<StoredPhoto[]> {
  if (rows.length === 0) return [];
  const paths = rows.flatMap((row) => [row.path, row.thumbnail_path]);
  const { data, error } = await supabase.storage.from(PHOTOS_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (error || !data) throw new Error("Não conseguimos criar os links das fotos.", { cause: error });

  const urls = new Map(data.flatMap((item) => (item.path && item.signedUrl ? [[item.path, item.signedUrl]] : [])));
  return rows.flatMap((row) => {
    const url = urls.get(row.path);
    const thumbnailUrl = urls.get(row.thumbnail_path);
    return url && thumbnailUrl
      ? [{ id: row.id, url, thumbnailUrl, width: row.width, height: row.height, altText: row.alt_text }]
      : [];
  });
}

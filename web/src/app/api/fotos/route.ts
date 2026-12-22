import { InvalidPhotoError, processPhoto } from "@/lib/photo-processing";
import {
  ALT_TEXT_MAX_LENGTH,
  altTextLength,
  normalizeAltText,
  photoErrorFromDatabase,
  UPLOAD_MAX_BYTES,
  type PhotoUploadError,
  type UploadPhotoResult,
} from "@/lib/photos";
import { PHOTOS_BUCKET, withSignedUrls } from "@/lib/supabase/photos";
import { createClient } from "@/lib/supabase/server";
import { signedUpUser } from "@/lib/supabase/signed-up-user";
import { isUuid } from "@/lib/visit-draft";

/**
 * Envio de uma foto para uma visita (seção 7.6, ADR 0017). Recebe a foto já reduzida pelo navegador,
 * recodifica em WebP sem nenhum metadado, gera a miniatura e salva as duas com a sessão de quem
 * enviou, sem a chave service_role. O banco confere se a visita é da pessoa e o limite de fotos; a
 * pasta do Storage só aceita arquivo de foto cadastrada. A foto recebida nunca é guardada.
 *
 * É uma rota, e não uma Server Action, porque recebe um arquivo: a rota não tem o limite de 1 MB das
 * Server Actions, e os testes de fluxo conseguem chamá-la direto, sem a tela.
 */

const status: Record<PhotoUploadError, number> = {
  photoInvalid: 400,
  photoTooBig: 413,
  altTextTooLong: 400,
  tooManyPhotos: 409,
  visitNotFound: 404,
  failed: 500,
};

function reply(result: UploadPhotoResult, code = 200) {
  return Response.json(result, { status: result.ok ? code : (result.sessionChanged ? 401 : status[result.error]) });
}

const fail = (error: PhotoUploadError) => reply({ ok: false, error });

/**
 * Só aceita pedido do próprio Lugora. O navegador sempre manda a origem num POST; outro site não
 * consegue fingir. O cookie da sessão já não iria junto (SameSite=Lax), mas a conferência não custa.
 */
function fromSameSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!fromSameSite(request)) return Response.json({ ok: false, error: "failed" }, { status: 403 });

  // Antes de ler o corpo: um envio grande demais nem é aberto.
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > UPLOAD_MAX_BYTES + 64 * 1024) return fail("photoTooBig");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("photoInvalid");
  }

  const screenUserId = form.get("screenUserId");
  const session = await signedUpUser(typeof screenUserId === "string" ? screenUserId : "");
  if ("sessionChanged" in session) return reply({ ok: false, error: "failed", sessionChanged: true });
  if (!("user" in session)) return fail("failed");

  const visitId = form.get("visitId");
  const file = form.get("photo");
  const altText = normalizeAltText(form.get("altText"));
  // Só "false" desliga: a galeria é opt-out em visita pública (seção 7.7). O banco desliga nas outras.
  const showInGallery = form.get("showInGallery") !== "false";

  if (!isUuid(visitId)) return fail("visitNotFound");
  if (!(file instanceof File) || file.size === 0) return fail("photoInvalid");
  if (file.size > UPLOAD_MAX_BYTES) return fail("photoTooBig");
  if (altText && altTextLength(altText) > ALT_TEXT_MAX_LENGTH) return fail("altTextTooLong");

  let processed;
  try {
    processed = await processPhoto(Buffer.from(await file.arrayBuffer()));
  } catch (error) {
    if (error instanceof InvalidPhotoError) return fail("photoInvalid");
    throw error;
  }

  const supabase = await createClient();

  // Primeiro o cadastro: o banco confere a visita e o limite antes de qualquer arquivo subir, e
  // devolve o caminho de cada um.
  const { data: row, error: insertError } = await supabase
    .from("photos")
    .insert({
      visit_id: visitId,
      width: processed.width,
      height: processed.height,
      alt_text: altText,
      show_in_gallery: showInGallery,
    })
    .select("id, path, thumbnail_path, width, height, alt_text")
    .single();
  if (insertError || !row) return fail(photoErrorFromDatabase(insertError));

  const bucket = supabase.storage.from(PHOTOS_BUCKET);
  const options = { contentType: "image/webp", upsert: false, cacheControl: "31536000" };
  const [photoUpload, thumbnailUpload] = await Promise.all([
    bucket.upload(row.path, processed.photo, options),
    bucket.upload(row.thumbnail_path, processed.thumbnail, options),
  ]);

  if (photoUpload.error || thumbnailUpload.error) {
    // Desfaz o que entrou, nesta ordem: o banco só tira o cadastro depois que os arquivos saem.
    await bucket.remove([row.path, row.thumbnail_path]);
    await supabase.from("photos").delete().eq("id", row.id);
    return fail("failed");
  }

  try {
    const [photo] = await withSignedUrls(supabase, [row]);
    if (!photo) return fail("failed");
    return reply({ ok: true, photo }, 201);
  } catch {
    return fail("failed");
  }
}

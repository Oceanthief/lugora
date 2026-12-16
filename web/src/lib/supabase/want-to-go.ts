import "server-only";

import { toSaoPauloDate } from "@/lib/format";
import { isPlaceFlagKind, type PlaceFlagKind } from "@/lib/place-flags";

import { createClient } from "./server";

/** O tipo da lista no banco (glossário). As listas de curadoria chegam na Fase 2. */
const WANT_TO_GO = "want_to_go";

/** Código do Postgres para "já existe": a lista ou o lugar repetido. */
export const UNIQUE_VIOLATION = "23505";

export type WantToGoEntry = {
  id: string;
  place: {
    id: string;
    name: string;
    category: string | null;
    isVerified: boolean;
    /** Fechou de vez (D2): sai da busca, mas continua na lista, com o selo. */
    isClosed: boolean;
    /** O que a própria pessoa já avisou. O RLS não entrega os avisos dos outros. */
    flagged: PlaceFlagKind[];
  };
  cityName: string;
  sourceUrl: string | null;
  /** AAAA-MM-DD no horário de Brasília. A tela mostra a data, nunca a hora. */
  addedOn: string;
};

/**
 * O Quero ir de quem está logado, do mais novo para o mais antigo. O RLS só
 * entrega os itens das listas da própria pessoa: não há como pedir a de outra.
 */
export async function getMyWantToGo(): Promise<WantToGoEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("list_items")
    .select(
      "id, source_url, created_at, lists!inner(kind), places(id, name, category, category_override, status, cities(name), place_confirmations(place_id), place_flags(kind))",
    )
    .eq("lists.kind", WANT_TO_GO)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Não conseguimos carregar o Quero ir.", { cause: error });

  return (data ?? []).flatMap((row) => {
    const place = row.places;
    // Lugar mesclado com outro sai da tela. Hoje nada mescla lugares: isso chega com a moderação, na Fase 2.
    if (!place || !place.cities) return [];
    return [
      {
        id: row.id,
        // A correção feita por quem usa o app vale mais que a categoria importada (D3).
        place: {
          id: place.id,
          name: place.name,
          category: place.category_override ?? place.category,
          // A mesma conta das buscas (D6): a confirmação só vem do banco quando já pode aparecer.
          isVerified: place.status !== "pending" || place.place_confirmations !== null,
          isClosed: place.status === "closed",
          flagged: place.place_flags.map((flag) => flag.kind).filter(isPlaceFlagKind),
        },
        cityName: place.cities.name,
        sourceUrl: row.source_url,
        addedOn: toSaoPauloDate(row.created_at),
      },
    ];
  });
}

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * O id da lista "Quero ir" da pessoa. A lista nasce com o primeiro lugar salvo.
 * O dono é sempre quem está logado: o banco preenche o user_id sozinho.
 */
export async function wantToGoListId(supabase: Client, userId: string): Promise<string | null> {
  const find = () =>
    supabase.from("lists").select("id").eq("user_id", userId).eq("kind", WANT_TO_GO).maybeSingle();

  const { data: found } = await find();
  if (found) return found.id;

  const { data: created, error } = await supabase.from("lists").insert({ kind: WANT_TO_GO }).select("id").single();
  if (created) return created.id;

  // Duas abas salvando ao mesmo tempo: a outra criou a lista primeiro.
  if (error?.code === UNIQUE_VIOLATION) {
    const { data } = await find();
    return data?.id ?? null;
  }
  return null;
}

import "server-only";

import {
  isFollowState,
  PEOPLE_RESULTS_LIMIT,
  peopleQueryTerms,
  type FollowState,
} from "@/lib/follows";

import { createClient } from "./server";

export type FollowCounts = { followers: number; following: number };

export type Person = {
  userId: string;
  name: string;
  username: string;
  isPrivate: boolean;
};

export type FollowEntry = Person & { status: Exclude<FollowState, "none"> };

/** Os números de seguir de um perfil, calculados pelo banco só com relações aceitas. */
export async function getFollowCounts(username: string): Promise<FollowCounts> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("follow_counts", {
    p_username: username,
  });
  if (error)
    throw new Error("Não conseguimos carregar os números de seguir.", {
      cause: error,
    });
  const row = data?.[0];
  return { followers: row?.followers ?? 0, following: row?.following ?? 0 };
}

/** A relação de quem está logado com outra pessoa. O RLS só entrega as relações da própria pessoa. */
export async function getFollowState(
  viewerId: string,
  targetId: string,
): Promise<FollowState> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("follows")
    .select("status")
    .eq("follower_id", viewerId)
    .eq("followee_id", targetId)
    .maybeSingle();
  return data && isFollowState(data.status) ? data.status : "none";
}

/** Quantos pedidos esperam resposta da própria pessoa. */
export async function getPendingRequestCount(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("follows")
    .select("follower_id", { count: "exact", head: true })
    .eq("followee_id", userId)
    .eq("status", "pending");
  return count ?? 0;
}

type FollowRow = {
  status: string;
  profiles: {
    id: string;
    name: string;
    username: string;
    is_private: boolean;
  } | null;
};

/** A hora em que alguém seguiu não sai pela API (Fatia 2): a ordem é pelo nome. */
function toEntries(rows: FollowRow[] | null): FollowEntry[] {
  return (rows ?? [])
    .flatMap((row) => {
      const profile = row.profiles;
      const status =
        row.status === "pending" || row.status === "active" ? row.status : null;
      if (!profile || !status) return [];
      const entry: FollowEntry = {
        userId: profile.id,
        name: profile.name,
        username: profile.username,
        isPrivate: profile.is_private,
        status,
      };
      return [entry];
    })
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name, "pt-BR") ||
        a.username.localeCompare(b.username),
    );
}

/** Quem a pessoa segue, com os pedidos ainda sem resposta. Só ela vê a lista (decisão de 23/12/2026). */
export async function getFollowing(userId: string): Promise<FollowEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follows")
    .select(
      "status, profiles!follows_followee_id_fkey(id, name, username, is_private)",
    )
    .eq("follower_id", userId);
  if (error)
    throw new Error("Não conseguimos carregar quem você segue.", {
      cause: error,
    });
  return toEntries(data as FollowRow[] | null);
}

/** Quem segue a pessoa, com os pedidos para ela responder. Só ela vê a lista. */
export async function getFollowers(userId: string): Promise<FollowEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follows")
    .select(
      "status, profiles!follows_follower_id_fkey(id, name, username, is_private)",
    )
    .eq("followee_id", userId);
  if (error)
    throw new Error("Não conseguimos carregar quem segue você.", {
      cause: error,
    });
  return toEntries(data as FollowRow[] | null);
}

/** Pessoas pelo nome ou pelo @, sem a própria. A consulta já vem limpa (normalizePeopleQuery). */
export async function searchPeople(
  query: string,
  viewerId: string,
): Promise<Person[]> {
  const supabase = await createClient();
  const terms = peopleQueryTerms(query);
  let request = supabase
    .from("profiles")
    .select("id, name, username, is_private")
    .neq("id", viewerId);
  request = terms.name
    ? request.or(
        `name.ilike.%${terms.name}%,username.ilike.%${terms.username}%`,
      )
    : request.ilike("username", `%${terms.username}%`);
  const { data, error } = await request
    .order("name")
    .limit(PEOPLE_RESULTS_LIMIT);
  if (error)
    throw new Error("Não conseguimos procurar pessoas.", { cause: error });
  return (data ?? []).map((row) => ({
    userId: row.id,
    name: row.name,
    username: row.username,
    isPrivate: row.is_private,
  }));
}

/** Se um perfil é privado: define o texto do botão ("Seguir" ou "Pedir para seguir"). */
export async function getIsPrivate(userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("is_private")
    .eq("id", userId)
    .maybeSingle();
  return data?.is_private ?? false;
}

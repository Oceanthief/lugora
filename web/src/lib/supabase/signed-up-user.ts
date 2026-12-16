import "server-only";

import { hasProfile } from "./profile";
import { getCurrentUser, type CurrentUser } from "./session";

/**
 * Toda Server Action pode ser chamada direto, sem a tela. Cada uma confere a
 * sessão e, como a tela fica viva na memória mesmo depois de outra pessoa
 * entrar, também se a tela é da mesma pessoa da sessão. Quem autoriza
 * continua sendo a sessão; o id da tela só serve para recusar.
 *
 * Fica fora dos arquivos "use server": lá, toda função exportada vira um
 * endereço que qualquer um pode chamar.
 */
export async function signedUpUser(
  screenUserId: string,
): Promise<{ user: CurrentUser } | { sessionChanged: true } | { failed: true }> {
  const user = await getCurrentUser();
  if (!user || user.id !== screenUserId) return { sessionChanged: true };
  // Sem cadastro, não há 18+ declarado.
  if (!(await hasProfile(user.id))) return { failed: true };
  return { user };
}

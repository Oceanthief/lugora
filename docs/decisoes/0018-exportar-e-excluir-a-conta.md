# 0018. Exportar os dados e excluir a conta

- **Status:** proposta
- **Data:** 2026-12-22

## Contexto

A seção 9.1 garante à pessoa o direito de "ver e exportar os próprios dados, corrigir e excluir a conta de verdade, incluindo as fotos no armazenamento". A Fatia 8 traz isso para a tela de Configurações. Quatro limites pesam:

- **O app não tem a chave `service_role`** (regra do `CLAUDE.md`). A função pronta do Supabase para apagar um login (`auth.admin.deleteUser`) exige essa chave.
- **Os arquivos das fotos não somem com a conta.** O Storage não tem ligação com o login, e o banco não deixa apagar arquivo por SQL. O ADR 0017 já avisava: a tela de excluir conta precisa apagá-los.
- **A API esconde algumas colunas** (ADR 0011): `created_at`, `is_resident` e `trip_id` das visitas não saem num `select` comum, mas são dados da pessoa.
- **A Vercel recusa respostas acima de 4,5 MB.** As fotos não cabem dentro do arquivo exportado.

## Opções consideradas

1. **Uma função na nuvem (Edge Function) com a chave `service_role`:** apaga tudo de uma vez. Contra: a chave sairia da máquina local, o que a regra proíbe.
2. **O app monta a exportação com várias consultas comuns:** usa só o que a API já mostra. Contra: as colunas escondidas ficariam de fora, e cada tabela seria uma consulta a mais.
3. **Funções do banco que só mexem nos dados de quem está logado, e os arquivos saem antes, com a sessão da própria pessoa:** sem chave nova, e o banco confere tudo.

## Decisão

**Opção 3.**

- **Exportar** (`GET /api/meus-dados`, uma rota, e não uma Server Action, porque devolve um arquivo):
  - A função `export_my_data()` junta num JSON tudo o que é de quem está logado: conta, perfil, cidade, consentimentos, visitas (com as colunas escondidas), viagens, Quero ir, cidades marcadas, avisos, lugares criados, fotos e quem a pessoa segue e quem a segue. Ela roda com permissão especial (`security definer`), mas só lê as linhas de `auth.uid()`. De outras pessoas, só o @ de quem segue e é seguido.
  - As fotos vêm como links que valem por 24 horas. Para baixar de novo, basta exportar outra vez.
  - O arquivo se chama `lugora-meus-dados-AAAA-MM-DD.json` e não fica guardado em cache.
- **Excluir**, nesta ordem:
  1. A pessoa digita o próprio @ para confirmar, com ou sem o @ e sem diferença de maiúsculas.
  2. O app lista os arquivos da pasta dela (`my_photo_files()`, que respeita as regras do Storage) e os apaga pela API do Storage, de 100 em 100, com a sessão dela. Saem também arquivos que tenham ficado sem cadastro.
  3. A função `delete_my_account(@)` confere o @ de novo e recusa se ainda houver arquivo na pasta. Depois, apaga o login. Perfil, consentimentos, visitas, fotos, viagens, listas, cidades marcadas, avisos e quem segue quem saem junto, pelas ligações do banco. Os lugares que a pessoa criou ficam, sem o nome dela, como a tela avisa.
  4. O app tira a sessão do navegador e abre `/conta-excluida` do zero, para apagar da memória as telas da conta.
- **Corrigir:** só o nome muda (decisão de 15/12/2026). O banco deixa de aceitar mudança no @ e na cidade de residência pela API.
- **Consentimentos:** `set_consent()` grava a resposta na versão atual da política, uma linha por finalidade e versão. As respostas a versões antigas ficam guardadas.

## Consequências

- Ninguém exclui a conta pela API deixando arquivos para trás: a função recusa enquanto houver arquivo.
- Se a exclusão parar no meio, a conta continua e pode faltar o arquivo de alguma foto. Basta tentar de novo: a lista de arquivos é refeita a cada tentativa.
- Uma sessão aberta em outro aparelho termina quando o acesso atual vence, em até 1 hora: o login não se renova mais. Até lá, o app não acha nada da pessoa, e o banco não deixa criar dado em nome de uma conta que não existe.
- O limite de 1.000 linhas da API não corta a exportação: a função devolve um valor só. Uma conta muito grande pode chegar perto dos 4,5 MB da Vercel; se isso acontecer, a exportação passa a ser feita em partes.
- Na nuvem, a função de excluir precisa que o dono das funções (`postgres`) possa apagar em `auth.users`. A permissão foi conferida no banco local e é conferida de novo na nuvem antes de aplicar a migração.

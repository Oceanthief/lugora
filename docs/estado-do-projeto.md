# Estado do projeto

**Atualizado em 04/12/2026.** Retrato de agora do Lugora. Todo agente lê este arquivo antes de qualquer tarefa (ver [agentes.md](agentes.md)). A história fica no [diário](diario.md).

## Objetivo

**Portfólio e beta juntos:** um app apresentável para mostrar no portfólio, que também aguenta um grupo pequeno de pessoas de verdade usando.

## Fatias

| Fatia | Estado |
| --- | --- |
| 0 a 3 | Concluídas, na `main`. |
| 4. Registro rápido e mapa | **Em andamento**, branch `fatia/04-registro-e-mapa`, PR #11 em rascunho com o CI verde. |
| 5 a 10 | A fazer. |

**O que a Fatia 4 já tem:**

- registro de visita;
- mapa;
- "Perto de você" no Registrar;
- proteção da API (limite de escritas por pessoa);
- busca ordenada também pelas visitas públicas.

**O que falta para fechar a Fatia 4:**

- aplicar a migração da busca no banco local e rodar `db reset` e `test db`;
- rodar o revisor de privacidade;
- tirar os prints;
- cronometrar o registro no celular.

A parte da nuvem sai da Fatia 4 e vira uma fatia curta própria.

**Fatias curtas combinadas** (ainda entram no roadmap):

- **Nuvem:**
  - e-mail do login pelo Resend, sem domínio por enquanto (só o Victor recebe);
  - reativar o Supabase;
  - conferir as variáveis da Vercel;
  - enviar a configuração e carregar os dados;
  - testar o GPS no celular;
  - atualizar o ADR 0012.
- **"Quero ir" de verdade:** listas salvas no banco, com RLS e testes. Hoje a aba mostra dados de demonstração.

## Pull requests abertos

| PR | O que é | Estado | Próximo passo |
| --- | --- | --- | --- |
| #11 | Fatia 4 | Rascunho, CI verde | Fechar a fatia |
| #16 | Next 16.4.6: corrige 7 falhas, entre elas vazamento de cache entre usuários | Pronto, **empilhado sobre o #11** | Conferir o mapa no navegador |
| #17 | Cabeçalhos de segurança e telas de erro em português | Rascunho, **empilhado sobre o #11** | Prints em 390 × 844 e 1280 × 800 |
| #18 | Primeira leva de agentes e esta memória do projeto | Pronto | Revisar e fazer o merge |
| #15 | Dependabot: saltos de versão grandes em PR próprio | Pronto | Revisar e fazer o merge |
| #14 | Dependabot: 13 atualizações do app, incluindo TypeScript 7 e ESLint 10 | Superado pelo #16 e pelo #15 | Fechar depois do merge do #16 |
| #12, #13 | Dependabot: DuckDB e python-dotenv nos pipelines | Pronto | Revisar |
| #1, #2, #5 | Dependabot: versões novas das GitHub Actions | Pronto | Revisar |

**Atenção:** antes do merge do #11, troque a base do #16 e do #17 para `main`. Se não trocar, o GitHub fecha os dois quando a branch da Fatia 4 for apagada.

## Ambientes

| Onde | Endereço | Estado |
| --- | --- | --- |
| PC | http://localhost:3000 | Precisa do Docker, de `npx supabase start` e de `npm run dev`. Com muitos programas abertos, falta memória |
| Celular na mesma Wi-Fi | `http://IP-do-PC:3000` | Abre, mas sem GPS e sem instalar, porque não é HTTPS |
| Preview da Vercel | https://lugora-git-fatia-04-registro-e-mapa-oceanthief.vercel.app | Protegido pelo login da Vercel. Entrar no Lugora ainda não funciona |
| Supabase na nuvem | projeto `lugora-homologacao` | **Pausado** (o plano grátis pausa depois de 7 dias sem uso). Tem as migrações até a Fatia 4. O login espera o e-mail próprio |

## Decisões da entrevista de 03/12/2026

| Pergunta | Decisão |
| --- | --- |
| Objetivo | Portfólio e beta juntos |
| Autonomia dos agentes | Trabalham em branch e abrem PR; o Victor revisa e faz o merge |
| Áreas com agentes | Desenvolvimento, qualidade e segurança, dados da base, operação e análises |
| Orçamento | Por enquanto, só o domínio. Outros custos, caso a caso. A viabilidade do Supabase será analisada |
| Memória do projeto | Só no repositório |
| Relatórios | Issues e PRs no GitHub, e um e-mail semanal |
| Rotina | Semanal; e-mail toda segunda, às 8h |
| Visual | Ver protótipos antes de implementar: mapa, perfil e feed, nos temas claro e escuro, com fotos |
| Primeiros agentes | Implementadores por área e revisor de PR |
| Problemas urgentes da auditoria | Corrigir todos, cada um num PR separado |
| E-mail do login | Resend sem domínio por enquanto; domínio antes do beta |
| "Quero ir" | Fatia curta de verdade |
| Busca | Aprovada a ordem pelas pessoas distintas com visita pública |
| Fatia 4 | Fechar e mover a nuvem para uma fatia curta própria |
| Depois dos urgentes | Protótipos visuais primeiro |

## Combinados com o Victor

- **Antes de cada migração,** mostrar o SQL e explicar as políticas de RLS em português simples. Para os agentes, isso vai na descrição do PR.
- **Merge** só pelo Victor.
- **Senhas e chaves** nunca passam pelo Claude: o Victor digita no painel ou no próprio terminal.
- **Arquivos soltos na raiz** que não estão no git ficam fora dele.
- **Na conta do Supabase,** só mexer nos projetos do Lugora.
- **Conversa e documentação** em português do Brasil, com explicações simples e evidência (testes, prints).

## Próximos passos, em ordem

1. Revisar os PRs urgentes: #16 (segurança do Next), #15 e #17.
2. Fechar a Fatia 4. Precisa de memória livre no PC para subir o banco local.
3. **Protótipos visuais** de mapa, perfil e feed, nos temas claro e escuro, com fotos, a partir de [design/referencias/](design/referencias/README.md).
4. Fatia curta da nuvem.
5. Fatia curta do "Quero ir".
6. Segunda leva de agentes: `vigia-semanal`, `curador-da-base` e `guardiao-da-memoria`.
7. Analisar a viabilidade do Supabase: custo, limites, pausa e espaço.
8. Registrar as ideias da pesquisa com a skill `ideia`: compatibilidade de gosto, salvar no "Quero ir" a partir de um link, livro da viagem e estatísticas.

## Riscos conhecidos

- **Espaço no plano grátis:** o banco tem 500 MB, e só os polígonos das cidades ocupam cerca de 285 MB.
- **Pausa do Supabase** depois de 7 dias sem uso.
- **Limite de login por IP:** com o login pelo servidor, todas as pessoas dividem o limite do IP da Vercel. Está no portão do beta.
- **PC com pouca memória:** o banco local, o build e o Playwright não cabem juntos. O build e o Playwright podem ficar para o CI.

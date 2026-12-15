# Estado do projeto

**Atualizado em 15/12/2026.** Retrato de agora do Lugora. Todo agente lê este arquivo antes de qualquer tarefa (ver [agentes.md](agentes.md)). A história fica no [diário](diario.md).

## Objetivo

**Portfólio e beta juntos:** um app apresentável para mostrar no portfólio, que também aguenta um grupo pequeno de pessoas de verdade usando.

## Fatias

| Fatia | Estado |
| --- | --- |
| 0 a 3 | Concluídas, na `main`. |
| 4. Registro rápido e mapa | **Concluída** na branch `fatia/04-registro-e-mapa` (PR #11). Antes do merge falta o Victor cronometrar um registro no celular. |
| 4.1 Protótipos visuais (curta) | **Em andamento.** O PR #21 entrou na branch da Fatia 4 em 04/12, com a página `/prototipos`. Faltam as fotos do Victor, a escolha de A ou B em cada tela e a retirada da página. Dois commits feitos depois do merge (as decisões de 04/12 e os 102 lugares) vão no PR da branch `auditoria/2026-12-15`. |
| 4.2 Nuvem de homologação (curta) | A fazer. Começa com o Victor criando a conta no Resend. |
| 4.3 "Quero ir" de verdade (curta) | A fazer. |
| 5 a 10 | A fazer. |

As fatias 4.1, 4.2 e 4.3 estão descritas no roadmap da branch da Fatia 4, que chega à `main` com o merge do #11.

**Verificação da Fatia 4 no PC (04/12/2026):**

| O quê | Resultado |
| --- | --- |
| Banco (`db reset` e `test db`) | 345 testes |
| App | lint e tipos sem erro, 302 testes, build ok |
| Testes de fluxo | 6 de 6, também com a migração nova |

Os prints foram feitos com o #16 e o #17 juntos.

**Revisão de privacidade da Fatia 4:**

| Achado | Gravidade | O que foi feito |
| --- | --- | --- |
| `publish_on` revelava a cidade onde a pessoa mora e as viagens dela | Médio | Migração `20261204114418_hide_publish_date`, aprovada pelo Victor em 04/12/2026 |
| Faltava teste de update direto na viagem de outra pessoa | Baixo | Teste novo no `16_trips_test.sql` |
| A dona lê a hora exata em que a própria viagem acaba | Baixo | Mantido, por decisão do Victor (ADR 0011) |

## Pull requests abertos

| PR | O que é | Estado | Próximo passo |
| --- | --- | --- | --- |
| #11 | Fatia 4. Já traz o #16, o #17 e a `main` atualizada | Pronto | Cronometrar no celular e fazer o merge (Victor) |
| (novo) | Branch `auditoria/2026-12-15`: os dois commits que ficaram fora do #21 e a [auditoria de 15/12](auditorias/2026-12-15.md). Base: branch da Fatia 4 | A abrir, com o OK do Victor | Merge antes do #11 |
| #12 | Dependabot: DuckDB nos pipelines | Pronto | Revisar |
| #2, #5 | Dependabot: versões novas das GitHub Actions (checkout e setup-python) | Pronto | Revisar |

Já foram feitos pelo Victor, em 04/12/2026: o merge do #18 e do #15 na `main`, e o do #16 e do #21 na branch da Fatia 4.

**Merge que falta:** o #11 na `main`, depois do cronômetro.

Também já entraram, pelo Victor: o #17 na branch da Fatia 4, e o #19, o #20 e o #13 do Dependabot na `main`. A Fatia 4 recebeu a `main` de novo (antes do #13).

**Merge é com o Victor.** O Claude Code bloqueia `gh pr merge` feito pelo Claude, mesmo com autorização na conversa (04/12/2026).

## Ambientes

| Onde | Endereço | Estado |
| --- | --- | --- |
| PC | http://localhost:3000 | Precisa do Docker, de `npx supabase start` e de `npm run dev`. Com muitos programas abertos, falta memória. Os protótipos (`/prototipos`) não precisam do banco |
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

## Decisões dos protótipos (04/12/2026)

Três pontos estão fora da visão v0.5.1. O Victor aprovou os três, e eles viraram tarefas no roadmap.

| Ponto | Decisão | Onde entra |
| --- | --- | --- |
| Perfil | Capa, bio e quatro lugares favoritos | Fatia 8 |
| Feed | "Em alta na cidade", só com visitas públicas e já publicadas. As visitas de quem você segue continuam em ordem de data | Fatia 9 |
| Computador | A barra de navegação fica embaixo, como no celular | Todas as telas |

## Combinados com o Victor

- **Antes de cada migração,** mostrar o SQL e explicar as políticas de RLS em português simples. Para os agentes, isso vai na descrição do PR.
- **Merge** só pelo Victor.
- **Senhas e chaves** nunca passam pelo Claude: o Victor digita no painel ou no próprio terminal.
- **Arquivos soltos na raiz** que não estão no git ficam fora dele.
- **Na conta do Supabase,** só mexer nos projetos do Lugora.
- **Conversa e documentação** em português do Brasil, com explicações simples e evidência (testes, prints).

## Próximos passos, em ordem

1. Victor: fazer o merge do PR da branch `auditoria/2026-12-15` e depois o do #11. A [auditoria de 15/12](auditorias/2026-12-15.md) sugere passar o cronômetro do registro para a Fatia 4.2, que tem HTTPS e GPS.
2. **Fatia 4.1:**
   - Victor põe as fotos em `Imagens\lugora-prototipos`, com o nome do lugar no arquivo;
   - o Claude roda `npm run fotos:prototipos` e tira os prints de novo;
   - o Victor escolhe A ou B de cada tela. Os três pontos fora da visão foram aprovados em 04/12 (veja "Decisões dos protótipos");
   - a escolha vai para `docs/design/identidade.md` e a página `/prototipos` sai do app.
3. Fatia 4.2 (nuvem), com o captcha no login (achado S1 da auditoria de 15/12).
4. Fatia 4.3 ("Quero ir").
5. Segunda leva de agentes: `vigia-semanal`, `curador-da-base` e `guardiao-da-memoria`.
6. Analisar a viabilidade do Supabase: custo, limites, pausa e espaço.
7. Registrar as ideias da pesquisa com a skill `ideia`: compatibilidade de gosto, salvar no "Quero ir" a partir de um link, livro da viagem e estatísticas. Junto, as ideias novas da auditoria de 15/12, se o Victor aprovar.
8. Victor: marcar a data da Fase 0 e começar o recrutamento, em paralelo às fatias.

## Riscos conhecidos

- **Espaço no plano grátis:** o banco tem 500 MB, e só os polígonos das cidades ocupam cerca de 285 MB.
- **Pausa do Supabase** depois de 7 dias sem uso.
- **Limite de login por IP:** com o login pelo servidor, todas as pessoas dividem o limite do IP da Vercel. Está no portão do beta.
- **PC com pouca memória e pouco disco:** em 04/12/2026, com Chrome, VS Code e Docker abertos, o banco local, o build e o Playwright rodaram, um de cada vez. O disco já chegou a 0,7 GB livres: confira antes de tarefas pesadas.
- **Qualidade da base:** há lugares sem categoria cujo nome é um perfil de rede social (um @ de Instagram, por exemplo), e um deles aparece no "Perto de você" do centro de JF. É tarefa para o `curador-da-base`.

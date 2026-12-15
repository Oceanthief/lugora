# Estado do projeto

**Atualizado em 15/12/2026.** Retrato de agora do Lugora. Todo agente lê este arquivo antes de qualquer tarefa (ver [agentes.md](agentes.md)). A história fica no [diário](diario.md).

## Objetivo

**Portfólio e beta juntos:** um app apresentável para mostrar no portfólio, que também aguenta um grupo pequeno de pessoas de verdade usando.

## Fatias

| Fatia | Estado |
| --- | --- |
| 0 a 4 | Concluídas, na `main`. A Fatia 4 entrou em 15/12/2026 (PR #11). O cronômetro no celular passou para a Fatia 4.2. |
| 4.1 Protótipos visuais (curta) | **Pausada** desde 15/12/2026, enquanto a 4.2 anda. O PR #21 está na `main` desde 15/12 (com o #11), com a página `/prototipos`. Faltam as fotos do Victor, a escolha de A ou B em cada tela e a retirada da página. Dois commits feitos depois do merge (as decisões de 04/12 e os 102 lugares) entraram com o #22, em 15/12. |
| 4.2 Nuvem de homologação (curta) | **Em andamento** desde 15/12/2026, no PR #26, que fica aberto até o fim da fatia. O captcha no login está pronto no código (ADR 0013). O passo a passo da nuvem, com quem faz cada passo, está no [guia da nuvem](guia-da-nuvem.md). Feitos em 15/12: projeto reativado, as duas migrações que faltavam, configuração do login (código de 6 dígitos, que na nuvem estava com 8) e as três variáveis do Preview na Vercel. O SMTP do Resend já estava cadastrado. O widget do Turnstile ("Lugora homologação") foi criado para o endereço do preview desta branch. Faltam: carga dos dados, captcha ligado no Supabase, testes do banco na nuvem e o teste no celular. |
| 4.3 "Quero ir" de verdade (curta) | A fazer. |
| 5 a 10 | A fazer. |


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

| PR | O quê | Estado |
| --- | --- | --- |
| #26 | Fatia 4.2: nuvem de homologação | Aberto até o fim da fatia. O endereço do preview dele é o que vai no widget do Turnstile |

Já foram feitos pelo Victor, em 04/12/2026: o merge do #18 e do #15 na `main`, e o do #16 e do #21 na branch da Fatia 4. Em 15/12/2026, o do #22 (auditoria e os dois commits que tinham ficado fora do #21) e o do #23 (merge pelo Claude), na branch da Fatia 4. No mesmo dia, o Claude fez o merge do #11 na `main`, com o CI todo verde. Depois, também na `main`, fez o merge do #24 (memória do projeto) e dos três PRs do Dependabot: #2 (`actions/checkout` v7), #5 (`actions/setup-python` v7) e #12 (DuckDB 2.0.1 ou mais nova). Antes, pediu ao Dependabot para refazer os três em cima da `main` atual, e o CI passou em todos. O CI da `main` passou depois dos merges.

Também já entraram, pelo Victor: o #17 na branch da Fatia 4, e o #19, o #20 e o #13 do Dependabot na `main`. A Fatia 4 recebeu a `main` de novo (antes do #13).

**Merge:** desde 15/12/2026, o Claude faz o merge sozinho, com o CI verde, por decisão do Victor. Os agentes continuam sem merge.

## Ambientes

| Onde | Endereço | Estado |
| --- | --- | --- |
| PC | http://localhost:3000 | Precisa do Docker, de `npx supabase start` e de `npm run dev`. Com muitos programas abertos, falta memória. Os protótipos (`/prototipos`) não precisam do banco |
| Celular na mesma Wi-Fi | `http://IP-do-PC:3000` | Abre, mas sem GPS e sem instalar, porque não é HTTPS |
| Preview da Vercel | https://lugora-git-fatia-042-nuvem-oceanthief.vercel.app | Branch da Fatia 4.2. Protegido pelo login da Vercel. Entrar no Lugora ainda não funciona: faltam os passos do guia da nuvem |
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
- **Merge** pelo Claude, sozinho, com o CI verde e na ordem certa dos PRs (decisão do Victor em 15/12/2026). O Victor também pode fazer. Os agentes nunca fazem merge.
- **Senhas e chaves** nunca passam pelo Claude: o Victor digita no painel ou no próprio terminal.
- **Arquivos soltos na raiz** que não estão no git ficam fora dele.
- **Na conta do Supabase,** só mexer nos projetos do Lugora.
- **Conversa e documentação** em português do Brasil, com explicações simples e evidência (testes, prints).

## Próximos passos, em ordem

1. **Fatia 4.2**, pelo [guia da nuvem](guia-da-nuvem.md). Primeiro passo: o Victor reativa o `lugora-homologacao` no painel do Supabase.
2. **Fatia 4.1** (o que falta é do Victor e pode andar junto):
   - Victor põe as fotos em `Imagens\lugora-prototipos`, com o nome do lugar no arquivo;
   - o Claude roda `npm run fotos:prototipos` e tira os prints de novo;
   - o Victor escolhe A ou B de cada tela. Os três pontos fora da visão foram aprovados em 04/12 (veja "Decisões dos protótipos");
   - a escolha vai para `docs/design/identidade.md` e a página `/prototipos` sai do app.
3. Fatia 4.3 ("Quero ir").
4. Segunda leva de agentes: `vigia-semanal`, `curador-da-base` e `guardiao-da-memoria`.
5. Analisar a viabilidade do Supabase: custo, limites, pausa e espaço.
6. Registrar as ideias da pesquisa com a skill `ideia`: compatibilidade de gosto, salvar no "Quero ir" a partir de um link, livro da viagem e estatísticas. Junto, as ideias novas da auditoria de 15/12, se o Victor aprovar.
7. Victor: marcar a data da Fase 0 e começar o recrutamento, em paralelo às fatias.

## Riscos conhecidos

- **Espaço no plano grátis:** o banco tem 500 MB, e só os polígonos das cidades ocupam cerca de 285 MB.
- **Pausa do Supabase** depois de 7 dias sem uso.
- **Limite de login por IP:** com o login pelo servidor, todas as pessoas dividem o limite do IP da Vercel. Está no portão do beta.
- **PC com pouca memória e pouco disco:** em 04/12/2026, com Chrome, VS Code e Docker abertos, o banco local, o build e o Playwright rodaram, um de cada vez. O disco já chegou a 0,7 GB livres: confira antes de tarefas pesadas.
- **Qualidade da base:** há lugares sem categoria cujo nome é um perfil de rede social (um @ de Instagram, por exemplo), e um deles aparece no "Perto de você" do centro de JF. É tarefa para o `curador-da-base`.

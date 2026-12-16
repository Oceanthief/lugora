# Estado do projeto

**Atualizado em 16/12/2026.** Retrato de agora do Lugora. Todo agente lê este arquivo antes de qualquer tarefa (ver [agentes.md](agentes.md)). A história fica no [diário](diario.md).

## Objetivo

**Portfólio e beta juntos:** um app apresentável para mostrar no portfólio, que também aguenta um grupo pequeno de pessoas de verdade usando.

## Fatias

| Fatia | Estado |
| --- | --- |
| 0 a 4 | Concluídas, na `main`. A Fatia 4 entrou em 15/12/2026 (PR #11). O cronômetro no celular passou para a Fatia 4.2. |
| 4.1 Protótipos visuais (curta) | **Pausada** enquanto a 4.3 anda (também ficou pausada durante a 4.2). O PR #21 está na `main` desde 15/12 (com o #11), com a página `/prototipos`. Faltam as fotos do Victor, a escolha de A ou B em cada tela e a retirada da página. Dois commits feitos depois do merge (as decisões de 04/12 e os 102 lugares) entraram com o #22, em 15/12. |
| 4.2 Nuvem de homologação (curta) | **Concluída** em 15/12/2026 (PR #26, merge pelo Claude com o CI verde). O Lugora funciona no preview, também no celular: login por código com captcha, cadastro, "Perto de você", busca e registro em menos de 20 segundos. Passo a passo e resultados no [guia da nuvem](guia-da-nuvem.md) e no roadmap. |
| 4.3 "Quero ir" de verdade (curta) | **Em andamento**, no PR #27. Pronta e testada no PC: 370 testes de banco, 370 de lógica e 7 de fluxo. Falta aplicar a migração `create_lists` na nuvem, cadastrar o endereço do preview no Turnstile e testar no celular. |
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

| PR | O quê | Falta |
| --- | --- | --- |
| #27 | Fatia 4.3, "Quero ir" de verdade | Migração na nuvem, endereço no Turnstile e teste no celular |

O #26 (Fatia 4.2) entrou na `main` em 15/12/2026, com merge pelo Claude. A branch `fatia/04.2-nuvem` continua no GitHub: o preview dela é a entrada da homologação até a próxima fatia.

Já foram feitos pelo Victor, em 04/12/2026: o merge do #18 e do #15 na `main`, e o do #16 e do #21 na branch da Fatia 4. Em 15/12/2026, o do #22 (auditoria e os dois commits que tinham ficado fora do #21) e o do #23 (merge pelo Claude), na branch da Fatia 4. No mesmo dia, o Claude fez o merge do #11 na `main`, com o CI todo verde. Depois, também na `main`, fez o merge do #24 (memória do projeto) e dos três PRs do Dependabot: #2 (`actions/checkout` v7), #5 (`actions/setup-python` v7) e #12 (DuckDB 2.0.1 ou mais nova). Antes, pediu ao Dependabot para refazer os três em cima da `main` atual, e o CI passou em todos. O CI da `main` passou depois dos merges.

Também já entraram, pelo Victor: o #17 na branch da Fatia 4, e o #19, o #20 e o #13 do Dependabot na `main`. A Fatia 4 recebeu a `main` de novo (antes do #13).

**Merge:** desde 15/12/2026, o Claude faz o merge sozinho, com o CI verde, por decisão do Victor. Os agentes continuam sem merge.

## Ambientes

| Onde | Endereço | Estado |
| --- | --- | --- |
| PC | http://localhost:3000 | Precisa do Docker, de `npx supabase start` e de `npm run dev`. Com muitos programas abertos, falta memória. Os protótipos (`/prototipos`) não precisam do banco |
| Celular na mesma Wi-Fi | `http://IP-do-PC:3000` | Abre, mas sem GPS e sem instalar, porque não é HTTPS |
| Preview da Vercel | https://lugora-git-fatia-042-nuvem-oceanthief.vercel.app | Branch da Fatia 4.2. Protegido pelo login da Vercel. Login, cadastro e registro funcionam, também no celular. Só o e-mail da conta do Resend recebe código (sem domínio) |
| Supabase na nuvem | projeto `lugora-homologacao` | Ativo desde 15/12/2026, com todas as migrações, a configuração do login, o SMTP do Resend e o captcha ligado. Dados: 219 países, 5.571 cidades e 19.419 lugares (317 MB de 500 MB). Volta a pausar depois de 7 dias sem uso |
| Cloudflare Turnstile | widget "Lugora homologação" | Só aceita os endereços cadastrados nele: hoje, o preview da branch da Fatia 4.2 |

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

## Decisão sobre editar o perfil (15/12/2026)

Depois do cadastro, só o **nome** pode ser editado (tarefa da Fatia 8). O nome de usuário e a cidade de residência ficam fixos. Os motivos estão nas ideias arquivadas, em [ideias-para-depois.md](ideias-para-depois.md).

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

1. **Fechar a Fatia 4.3** (PR #27):
   - o Victor aprova o SQL e o Claude aplica a migração na nuvem;
   - o Victor acrescenta o endereço do preview no widget do Turnstile (veja "Riscos conhecidos");
   - o Victor testa no celular, e o Claude faz o merge com o CI verde.
2. Fatia 4.1, que volta quando a 4.3 fechar:
   - Victor põe as fotos em `Imagens\lugora-prototipos`, com o nome do lugar no arquivo;
   - o Claude roda `npm run fotos:prototipos` e tira os prints de novo;
   - o Victor escolhe A ou B de cada tela. Os três pontos fora da visão foram aprovados em 04/12 (veja "Decisões dos protótipos");
   - a escolha vai para `docs/design/identidade.md` e a página `/prototipos` sai do app.
3. Segunda leva de agentes: `vigia-semanal`, `curador-da-base` e `guardiao-da-memoria`.
4. Analisar a viabilidade do Supabase: custo, limites, pausa e espaço.
5. Registrar as ideias da pesquisa com a skill `ideia`: compatibilidade de gosto, salvar no "Quero ir" a partir de um link, livro da viagem e estatísticas. Junto, as ideias novas da auditoria de 15/12, se o Victor aprovar.
6. Victor: marcar a data da Fase 0 e começar o recrutamento, em paralelo às fatias.

## Riscos conhecidos

- **Espaço no plano grátis:** o banco da nuvem tem 500 MB e já usa 317 MB (15/12/2026), quase tudo nos contornos de cidades e países.
- **Captcha e branches novas:** as variáveis da Vercel valem para todo preview, mas o widget do Turnstile só aceita os endereços cadastrados. No preview de uma branch nova, o login fica bloqueado até o endereço dela entrar no widget.
- **Certificado do banco:** o script `pipelines/preparar-nuvem.ps1` exige conexão criptografada, mas não confere o certificado do servidor (`verify-full`). Para a produção (Fatia 10), baixar o certificado do Supabase e conferir.
- **Testes do banco na nuvem:** `npx supabase test db --linked` falha por permissão (o usuário temporário da CLI não tem as permissões do `postgres`). Use o script, com a senha digitada pelo Victor.
- **Pausa do Supabase** depois de 7 dias sem uso.
- **Limite de login por IP:** com o login pelo servidor, todas as pessoas dividem o limite do IP da Vercel. Está no portão do beta.
- **PC com pouca memória e pouco disco:** em 04/12/2026, com Chrome, VS Code e Docker abertos, o banco local, o build e o Playwright rodaram, um de cada vez. O disco já chegou a 0,7 GB livres: confira antes de tarefas pesadas. Em 15/12/2026, a memória acabou durante os testes do banco e o Docker travou; só reiniciar o Windows resolveu.
- **Qualidade da base:** há lugares sem categoria cujo nome é um perfil de rede social (um @ de Instagram, por exemplo), e um deles aparece no "Perto de você" do centro de JF. É tarefa para o `curador-da-base`.

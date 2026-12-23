# Estado do projeto

**Atualizado em 22/12/2026.** Retrato de agora do Lugora. Todo agente lê este arquivo antes de qualquer tarefa (ver [agentes.md](agentes.md)). A história fica no [diário](diario.md).

## Objetivo

**Portfólio e beta juntos:** um app apresentável para mostrar no portfólio, que também aguenta um grupo pequeno de pessoas de verdade usando.

## Fatias

| Fatia | Estado |
| --- | --- |
| 0 a 4 | Concluídas, na `main`. A Fatia 4 entrou em 15/12/2026 (PR #11). O cronômetro no celular passou para a Fatia 4.2. |
| 4.1 Protótipos visuais (curta) | **Concluída** em 16/12/2026 (PR #21 e PR #28). O Victor escolheu uma direção para o mapa, o perfil e o feed (veja "Decisões dos protótipos"). A página `/prototipos` saiu do app e fica no histórico do git, no commit `ded2e3a`. |
| 4.2 Nuvem de homologação (curta) | **Concluída** em 15/12/2026 (PR #26, merge pelo Claude com o CI verde). O Lugora funciona no preview, também no celular: login por código com captcha, cadastro, "Perto de você", busca e registro em menos de 20 segundos. Passo a passo e resultados no [guia da nuvem](guia-da-nuvem.md) e no roadmap. |
| 4.3 "Quero ir" de verdade (curta) | **Concluída** em 16/12/2026 (PR #27, merge pelo Claude com o CI verde). A lista usa dados reais e só a dona vê. Testada pelo Victor no celular, pelo preview. 370 testes de banco, 370 de lógica e 7 de fluxo. |
| 5 Lugares novos e sinalizações | **Concluída** em 16/12/2026, em duas entregas: criar lugar (PR #29) e informar problema (PR #30), com merge pelo Claude e o CI verde. O Victor testou no celular, e o lugar criado, as visitas e o aviso foram conferidos na nuvem. 507 testes de banco, 401 de lógica e 11 de fluxo. |
| 6 Cidades já visitadas e abas do mapa | **Concluída** em 17/12/2026, em três entregas, com merge pelo Claude e o CI verde: "Já estive" (PR #31), visual novo do mapa (PR #32) e mapa de países (PR #33). O Victor testou as três no celular, e o que ele gravou foi conferido na nuvem. 554 testes de banco, 454 de lógica, 179 do pipeline e 14 de fluxo. |
| 7 Fotos | **Concluída** em 22/12/2026, em duas entregas, com merge pelo Claude e o CI verde: foto no registro (PR #34) e "Completar depois" com a foto no cartão do mapa (PR #35). O Victor testou as duas no celular, e a nuvem foi conferida só com leitura. 602 testes de banco, 498 de lógica e 20 de fluxo. |
| 8 Perfil, estatísticas e privacidade | **Em andamento** desde 22/12/2026, em três entregas. A **Entrega 1** (Configurações e direitos da LGPD) entrou na `main` em 22/12/2026 (PR #36, merge pelo Claude com o CI verde) e foi testada pelo Victor no celular depois do merge. A **Entrega 2** (perfil público, `/perfil/[username]` e "Ver como os outros veem") entrou na `main` em 23/12/2026 (PR #39). A **Entrega 3** (visual do perfil: capa, favoritos, bio, Diário por mês com fotos e o selo "1º a registrar") entrou na `main` em 23/12/2026 (PR #40). As duas migrações estão na nuvem desde 23/12/2026, com o SQL aprovado, e os dois merges foram só com os testes automáticos, por decisão do Victor. Falta o teste dele no celular, pelo preview da `fatia/08-visual-do-perfil`, que ainda não está no Turnstile. Com isso, as três entregas da Fatia 8 estão na `main`; a fatia fecha com o teste no celular. As decisões do Victor estão abaixo e no roadmap. 709 testes de banco, 545 de lógica e 25 de fluxo. |
| 9 Seguir e feed | **Em andamento** desde 23/12/2026, em três entregas, com o plano e as recomendações aprovados pelo Victor. A **Entrega 1** (seguir e perfil privado) entrou na `main` em 23/12/2026 (PR #41). A **Entrega 2** (feed e "Em alta") entrou em 23/12/2026 (PR #42). A **Entrega 3** (bloquear e denunciar) entrou em 23/12/2026 (PR #43). Os três merges foram pelo Claude com o CI verde, só com os testes automáticos, por decisão do Victor; as três migrações (`20261223125240_follow_users`, `20261223140006_feed_and_trending`, `20261223170000_blocks_and_reports`) estão na nuvem desde 23/12/2026, com o SQL aprovado. Com isso, as três entregas estão na `main`; a fatia fecha com o teste do Victor no celular, pelo preview da `fatia/09-seguir-e-feed`, que ainda não está no Turnstile. 801 testes de banco, 578 de lógica e 28 de fluxo. |
| 10 Atualização da base e preparação do beta | **Em andamento** desde 23/12/2026, em cinco entregas, com o plano e as recomendações aprovados pelo Victor. A **Entrega 1** (métricas e páginas públicas: tabela `events`, `/sobre`, `/termos`, política revisada, licenças no repositório) entrou na `main` em 23/12/2026 (PR #44, merge pelo Claude com o CI verde, só com os testes automáticos); a migração `20261223210000_events_and_legal` está na nuvem desde 23/12/2026. 833 testes de banco, 581 de lógica e 30 de fluxo. A **Entrega 2** (atualização incremental do Overture: `atualizar_lugares.py`, avisos do pipeline em `place_flags`, ADR 0021) está pronta no PR #45 (rascunho) e espera o SQL aprovado e a migração na nuvem; 3 a 5 por fazer; a 3 e a 4 dependem do domínio e do projeto de produção, que são do Victor. |
| 10 | A fazer. |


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

- **#45** `fatia/10-preparacao-do-beta` → `main`: Fatia 10, Entrega 2 (atualização incremental do Overture). Rascunho. A migração `20261223230000_import_flags` está na nuvem desde 23/12/2026; espera a primeira rodada real do script, pelo Victor, com `preparar-nuvem.ps1 -Atualizar 2026-11-18.0 -Simular`, e o merge.

Em 23/12/2026 entrou na `main` o #44 (Entrega 1 da Fatia 10), com merge pelo Claude e o CI verde, só com os testes automáticos. A migração `20261223210000_events_and_legal` já estava na nuvem, aplicada pelo Victor. A branch `fatia/10-preparacao-do-beta` segue como a branch da fatia.

Em 23/12/2026 entrou na `main` o #43 (Entrega 3 da Fatia 9), com merge pelo Claude e o CI verde, só com os testes automáticos. A migração `20261223170000_blocks_and_reports` já estava na nuvem, aplicada pelo Victor. Com isso, as três entregas da Fatia 9 estão na `main`; a branch `fatia/09-seguir-e-feed` continua no GitHub para o preview do teste no celular.

Em 23/12/2026 entraram na `main` o #41 (Entrega 1 da Fatia 9) e o #42 (Entrega 2), com merge pelo Claude e o CI verde, só com os testes automáticos. As migrações `20261223125240_follow_users` e `20261223140006_feed_and_trending` já estavam na nuvem, aplicadas pelo Victor. A branch `fatia/09-seguir-e-feed` segue como a branch da fatia, para as Entregas 2 e 3. Falta regerar o `database.types.ts`, editado à mão.

Em 23/12/2026 entraram na `main` o #39 (Entrega 2 da Fatia 8) e o #40 (Entrega 3), com merge pelo Claude e o CI verde, **só com os testes automáticos**, por decisão do Victor. As migrações `20261222220811_public_profile` e `20261222235324_profile_visual` já estavam na nuvem, aplicadas pelo Victor com `npx supabase db push --remote` (a CLI estava sem login e sem vínculo neste PC; ele refez os dois). A branch `fatia/08-visual-do-perfil` continua no GitHub: o preview dela é o próximo a entrar no Turnstile, para o teste das Entregas 2 e 3 no celular. Falta regerar o `database.types.ts`, editado à mão nos dois PRs.
- **#37** (rascunho, só documentação): a [pesquisa de 22/12/2026](pesquisas/2026-12-22-viajantes-app-e-concorrentes.md) sobre o Viajantes App, os concorrentes e a base de Juiz de Fora. Espera a leitura do Victor.

Em 22/12/2026 entrou na `main` o #36 (Entrega 1 da Fatia 8), com merge pelo Claude e o CI verde, **só com os testes automáticos**, por decisão do Victor. A migração `20261222190052_account_settings` já estava na nuvem, com o SQL aprovado. O teste no celular não foi feito: o preview da `fatia/08-configuracoes` ainda não está no Turnstile. A branch continua no GitHub.

Em 22/12/2026 entraram na `main` o #34 e o #35 (as duas entregas da Fatia 7), com merge pelo Claude e o CI verde. A branch `fatia/07-completar-depois` continua no GitHub: o preview dela, já liberado no Turnstile, é a entrada da homologação até a próxima fatia. A `fatia/07-fotos-no-registro` e a `fatia/06-mapa-de-paises` não são mais necessárias.

Em 17/12/2026 entraram na `main` o #31, o #32 e o #33 (as três entregas da Fatia 6), com merge pelo Claude e o CI verde. A branch `fatia/06-mapa-de-paises` continua no GitHub: o preview dela é a entrada da homologação até a próxima fatia. A `fatia/06-visual-do-mapa` não é mais necessária.

Em 16/12/2026 entraram na `main` o #27 (Fatia 4.3), o #28 (fim da Fatia 4.1), o #29 e o #30 (Fatia 5), e em 15/12 o #26 (Fatia 4.2), todos com merge pelo Claude. As branches `fatia/04.2-nuvem`, `fatia/04.3-quero-ir`, `fatia/05-lugares-novos`, `fatia/05-sinalizacoes` e `fatia/06-ja-estive` não são mais necessárias.

Já foram feitos pelo Victor, em 04/12/2026: o merge do #18 e do #15 na `main`, e o do #16 e do #21 na branch da Fatia 4. Em 15/12/2026, o do #22 (auditoria e os dois commits que tinham ficado fora do #21) e o do #23 (merge pelo Claude), na branch da Fatia 4. No mesmo dia, o Claude fez o merge do #11 na `main`, com o CI todo verde. Depois, também na `main`, fez o merge do #24 (memória do projeto) e dos três PRs do Dependabot: #2 (`actions/checkout` v7), #5 (`actions/setup-python` v7) e #12 (DuckDB 2.0.1 ou mais nova). Antes, pediu ao Dependabot para refazer os três em cima da `main` atual, e o CI passou em todos. O CI da `main` passou depois dos merges.

Também já entraram, pelo Victor: o #17 na branch da Fatia 4, e o #19, o #20 e o #13 do Dependabot na `main`. A Fatia 4 recebeu a `main` de novo (antes do #13).

**Merge:** desde 15/12/2026, o Claude faz o merge sozinho, com o CI verde, por decisão do Victor. Os agentes continuam sem merge.

## Ambientes

| Onde | Endereço | Estado |
| --- | --- | --- |
| PC | http://localhost:3000 | Precisa do Docker, de `npx supabase start` e de `npm run dev`. Com muitos programas abertos, falta memória |
| Celular na mesma Wi-Fi | `http://IP-do-PC:3000` | Abre, mas sem GPS e sem instalar, porque não é HTTPS |
| Preview da Vercel | https://lugora-git-fatia-07-completar-depois-oceanthief.vercel.app | Branch da Entrega 2 da Fatia 7. Protegido pelo login da Vercel. Login, cadastro e registro funcionam, também no celular. Só o e-mail da conta do Resend recebe código (sem domínio). O preview da `fatia/08-configuracoes` entra no lugar depois de liberado no Turnstile |
| Supabase na nuvem | projeto `lugora-homologacao` | Ativo desde 15/12/2026, com todas as migrações, a configuração do login, o SMTP do Resend e o captcha ligado. Dados: 219 países, 53 territórios, 93.539 cidades (87.968 do exterior, só com o ponto) e 19.420 lugares (357 MB de 500 MB, em 17/12/2026). Volta a pausar depois de 7 dias sem uso |
| Cloudflare Turnstile | widget "Lugora homologação" | Só aceita os endereços cadastrados nele: hoje, inclui os previews das branches da Fatia 4.3, da Fatia 5, das três entregas da Fatia 6 e das duas da Fatia 7. Faltam os da `fatia/08-perfil-publico` e da `fatia/08-visual-do-perfil` |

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

## Decisão sobre fechar lugares (16/12/2026)

Um lugar que nunca teve visita no Lugora só fecha com 2 avisos de pessoas diferentes. O fechamento com 1 aviso vale só para o lugar que já teve visita, mas nenhuma nos últimos 6 meses. Sem isso, uma pessoa sozinha poderia fechar quase toda a base, que ainda não tem visitas. Entrou na Entrega 2 da Fatia 5 ([ADR 0014](decisoes/0014-criacao-de-lugares.md)).

## Decisões sobre territórios e áreas em disputa (17/12/2026)

- **Território conta como país à parte:** Porto Rico, Groenlândia e Hong Kong são pintados e contados separados do país dono.
- **Área em disputa não conta como país:** a cidade conta como cidade e aparece com o aviso "(área em disputa)"; o mapa não pinta a área. Jerusalém, que a base põe na Cisjordânia, conta como cidade, sem país. O Kosovo conta como país.

Estão no [ADR 0016](decisoes/0016-mapa-de-paises.md). Na aba Viagens, a cor de cada país conta os lugares visitados em viagem, os mesmos que a lista mostra embaixo dele.

## Decisão sobre o GPS das fotos (17/12/2026)

O GPS da foto só sugere lugares para quem ligou "Localização precisa do celular", o mesmo consentimento do "Perto de você". Sem ele, a foto sugere só a data. A posição não é guardada.

## Decisões da Fatia 8 (22/12/2026)

- **Capa do perfil:** automática. É a foto do primeiro favorito, e quem vê o perfil só a vê se puder ver essa foto. Sem foto, uma faixa de cor.
- **Aba Listas:** fica para a Fase 2, junto com as listas públicas.
- **Selo "1º a registrar":** entra agora, no banco e no Diário do perfil, com a regra do teste de aceitação 9.

## Decisões da Fatia 10 (23/12/2026)

Plano em cinco entregas aprovado com as recomendações: (1) métricas e páginas públicas; (2) atualização incremental do Overture; (3) login e e-mail; (4) produção e aceite; (5) importar a Fase 0.

| Tema | Decisão |
| --- | --- |
| Fase 0 | Ainda não aconteceu. A fatia fecha com o importador pronto e testado com dados fictícios; a importação real vira item do portão do beta |
| Domínio | Compra do Victor; o SMTP próprio, o contato dos termos e o endereço público esperam por ele |
| Projeto de produção | O plano grátis permite dois projetos: o "Oceanthief's Project" sai (o Victor apaga) para dar lugar ao de produção |
| Contato | Um e-mail do projeto, no domínio, e não o pessoal |
| Login com Google | Fica, na Entrega 3; o Victor cria as credenciais no Google Cloud |
| Eventos × consentimento | Os eventos só ficam ligados à pessoa com o consentimento de análises; sem ele, contam só volume (ADR 0020, proposta do Claude para o Victor confirmar) |
| Atualização mensal | Pelo changelog do Overture, com o snapshot inteiro como reserva (`--completo`); o registro removido vira aviso "fechou de vez" do pipeline, sem pessoa, que conta junto com os avisos das pessoas e nunca fecha um lugar sozinho (ADR 0021, proposta do Claude para o Victor confirmar) |

## Decisões da Fatia 9 (23/12/2026)

Plano em três entregas aprovado com as quatro recomendações do Claude:

- **Perfil privado:** só muda o seguir. Seguir exige aprovação, e as visitas "seguidores" ficam atrás disso. Visita pública continua pública para quem está logado.
- **Listas de quem segue e de seguidores:** só a própria pessoa vê. Os números aparecem para todo mundo no perfil.
- **Bloqueio em mão dupla:** ao bloquear, os dois deixam de se ver.
- **"Em alta":** da cidade de residência de quem está vendo. Sem cidade, a fileira não aparece.

## Decisões dos protótipos

**Visual, em 16/12/2026.** Os detalhes estão em [identidade.md](design/identidade.md#direções-das-próximas-telas).

| Tela | Escolha | Onde entra |
| --- | --- | --- |
| Mapa | Pílulas com a nota sobre um mapa calmo, escuro no tema escuro | Fatia 6 |
| Perfil | Capa, favoritos e diário em lista | Fatia 8 |
| Feed | Lista do mais recente, com o "Em alta" também no celular | Fatia 9 |

**Escopo, em 04/12/2026.** Três pontos estão fora da visão v0.5.1. O Victor aprovou os três, e eles viraram tarefas no roadmap.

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

1. **Fatia 8, teste no celular:** o Victor põe `lugora-git-fatia-08-visual-do-perfil-oceanthief.vercel.app` no widget do Turnstile e testa no celular as Entregas 2 e 3: bio, favoritos, capa, Diário, aba Quero ir, "Ver como os outros veem" e o @ dele aberto por outra conta. Com isso, a Fatia 8 fecha. Regerar o `database.types.ts` com o Docker e conferir o diff.
2. **Fatia 9, teste no celular:** o Victor põe `lugora-git-fatia-09-seguir-e-feed-oceanthief.vercel.app` no widget do Turnstile e testa as três entregas com duas contas: seguir, perfil privado e pedido, feed com foto e "Em alta", denunciar, bloquear e desbloquear. Com isso, a Fatia 9 fecha.
3. **Fatia 10, Entrega 2 (atualização incremental do Overture):** PR #45 em rascunho, migração na nuvem. O Victor roda `powershell -ExecutionPolicy Bypass -File pipelines\preparar-nuvem.ps1 -Atualizar 2026-11-18.0 -Simular` (a senha é digitada escondida), depois sem `-Simular`, depois a release 2026-12-16.0; então o merge. As Entregas 3 e 4 esperam o domínio, as credenciais do Google e o projeto de produção, que são do Victor.
4. **Decisão do Victor, pendente:** a página do lugar (`/lugar/[id]`) está no glossário e nos testes de aceitação 1, 6 e 9 da seção 9.5, mas em nenhuma fatia do roadmap. Falta decidir onde ela entra.
5. **Ideias do Viajantes App** (site de turismo de natureza visto em 22/12/2026): "Como chegar" no cartão do lugar, registrar sem internet e atributos práticos dos lugares ("aceita pet"). Esperam o Victor dizer se viram registro com a skill `ideia`.
6. **Links do lugar no perfil:** quando `/lugar/[id]` tiver fatia, os favoritos e o Diário passam a abrir a página do lugar.
7. Segunda leva de agentes: `vigia-semanal`, `curador-da-base` e `guardiao-da-memoria`.
8. Analisar a viabilidade do Supabase: custo, limites, pausa e espaço.
9. Registrar as ideias da pesquisa com a skill `ideia`: compatibilidade de gosto, salvar no "Quero ir" a partir de um link, livro da viagem e estatísticas. Junto, as ideias novas da auditoria de 15/12, se o Victor aprovar.
10. Victor: marcar a data da Fase 0 e começar o recrutamento, em paralelo às fatias.
11. Victor, sem pressa: juntar fotos próprias ou com licença para as telas do README e do portfólio. As dos protótipos são de outros autores e não podem ser publicadas.

## Riscos conhecidos

- **Tipos do banco editados à mão:** o PC do Victor estava sem Docker em 22/12/2026, e as funções e a tabela novas das Entregas 2 e 3 da Fatia 8 entraram no `database.types.ts` à mão. Regerar com `npx supabase gen types typescript --local` depois de aplicar a migração localmente e conferir que o diff é só formatação.
- **Página anterior escondida no DOM:** ao navegar entre telas, o Next 16 guarda a página anterior escondida. Nos testes de fluxo, conte só elementos visíveis (o `visible()` dos helpers), senão textos da tela anterior entram na contagem.
- **Arquivos de foto sem cadastro:** a API do Storage ainda permite, com precisão e mexendo direto nela, deixar arquivos sem cadastro na própria pasta (ADR 0017). A cada conferência da nuvem, contar os arquivos da pasta `photos` sem foto cadastrada; antes de abrir ao público, limpar.
- **GPS das fotos no celular:** o Android novo e o iPhone (na foto tirada na hora) às vezes tiram o GPS antes de entregar a foto ao navegador. Aí, o app só sugere a data.
- **Teste instável do Quero ir:** no CI do #35, o teste de fluxo do Quero ir falhou uma vez e passou ao rodar de novo. Ao entrar de novo logo depois de sair da conta, a ida para `/entrar` foi interrompida por outra ida para `/perfil`. Se voltar a falhar, olhar o `signOut` dos testes de fluxo.
- **Limite de 1.000 linhas da API:** o mapa, o perfil e "Completar depois" leem as visitas e as fotos pela API, que entrega no máximo 1.000 linhas por pedido (`max_rows`). Acima disso, os números e a lista sairiam errados. Está longe na beta; resolver com paginação ou uma função do banco antes de chegar perto.
- **Espaço no plano grátis:** o banco da nuvem tem 500 MB e já usa 357 MB (17/12/2026), quase tudo nos contornos de cidades e países. Os contornos do mapa de países ficam num arquivo do app, fora do banco (ADR 0016).
- **Captcha e branches novas:** as variáveis da Vercel valem para todo preview, mas o widget do Turnstile só aceita os endereços cadastrados. No preview de uma branch nova, o login fica bloqueado até o endereço dela entrar no widget.
- **Certificado do banco:** o script `pipelines/preparar-nuvem.ps1` exige conexão criptografada, mas não confere o certificado do servidor (`verify-full`). Para a produção (Fatia 10), baixar o certificado do Supabase e conferir.
- **Testes do banco na nuvem:** `npx supabase test db --linked` falha por permissão (o usuário temporário da CLI não tem as permissões do `postgres`). Use o script, com a senha digitada pelo Victor.
- **Pausa do Supabase** depois de 7 dias sem uso.
- **Limite de login por IP:** com o login pelo servidor, todas as pessoas dividem o limite do IP da Vercel. Está no portão do beta.
- **PC com pouca memória e pouco disco:** em 04/12/2026, com Chrome, VS Code e Docker abertos, o banco local, o build e o Playwright rodaram, um de cada vez. O disco já chegou a 0,7 GB livres: confira antes de tarefas pesadas. Em 15/12/2026, a memória acabou durante os testes do banco e o Docker travou; só reiniciar o Windows resolveu.
- **Qualidade da base:** há lugares sem categoria cujo nome é um perfil de rede social (um @ de Instagram, por exemplo), e um deles aparece no "Perto de você" do centro de JF. É tarefa para o `curador-da-base`.

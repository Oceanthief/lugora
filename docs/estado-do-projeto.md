# Estado do projeto

**Atualizado em 17/12/2026.** Retrato de agora do Lugora. Todo agente lê este arquivo antes de qualquer tarefa (ver [agentes.md](agentes.md)). A história fica no [diário](diario.md).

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
| 7 Fotos | **Em andamento** desde 17/12/2026, em duas entregas: foto no registro e "Completar depois". A **Entrega 1**, foto no registro, terminou em 22/12/2026 (PR #34, merge pelo Claude com o CI verde): testada pelo Victor no celular e conferida na nuvem. 602 testes de banco, 485 de lógica e 18 de fluxo. A **Entrega 2**, "Completar depois" e a foto no cartão do mapa, está pronta no PR #35 e espera o teste no celular. |
| 8 a 10 | A fazer. |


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

- **#35** (rascunho), Fatia 7, Entrega 2: "Completar depois" e a foto no cartão do mapa. Sem migração. Antes do merge: o Victor põe o endereço do preview no Turnstile (`lugora-git-fatia-07-completar-depois-oceanthief.vercel.app`) e testa no celular; o Claude confere a nuvem só com leitura.

Em 22/12/2026 entrou na `main` o #34 (Fatia 7, Entrega 1), com merge pelo Claude e o CI verde. A branch `fatia/07-fotos-no-registro` continua no GitHub: o preview dela, já liberado no Turnstile, é a entrada da homologação até a próxima entrega. A `fatia/06-mapa-de-paises` não é mais necessária.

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
| Preview da Vercel | https://lugora-git-fatia-06-mapa-de-paises-oceanthief.vercel.app | Branch da Entrega 3 da Fatia 6. Protegido pelo login da Vercel. Login, cadastro e registro funcionam, também no celular. Só o e-mail da conta do Resend recebe código (sem domínio) |
| Supabase na nuvem | projeto `lugora-homologacao` | Ativo desde 15/12/2026, com todas as migrações, a configuração do login, o SMTP do Resend e o captcha ligado. Dados: 219 países, 53 territórios, 93.539 cidades (87.968 do exterior, só com o ponto) e 19.420 lugares (357 MB de 500 MB, em 17/12/2026). Volta a pausar depois de 7 dias sem uso |
| Cloudflare Turnstile | widget "Lugora homologação" | Só aceita os endereços cadastrados nele: hoje, inclui os previews das branches da Fatia 4.3, da Fatia 5 e das três entregas da Fatia 6 |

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

1. **Fatia 7** (fotos): fechar a Entrega 2 (PR #35): Turnstile, teste no celular, conferência na nuvem e merge. Com ela, a Fatia 7 termina.
2. Segunda leva de agentes: `vigia-semanal`, `curador-da-base` e `guardiao-da-memoria`.
3. Analisar a viabilidade do Supabase: custo, limites, pausa e espaço.
4. Registrar as ideias da pesquisa com a skill `ideia`: compatibilidade de gosto, salvar no "Quero ir" a partir de um link, livro da viagem e estatísticas. Junto, as ideias novas da auditoria de 15/12, se o Victor aprovar.
5. Victor: marcar a data da Fase 0 e começar o recrutamento, em paralelo às fatias.
6. Victor, sem pressa: juntar fotos próprias ou com licença para as telas do README e do portfólio. As dos protótipos são de outros autores e não podem ser publicadas.

## Riscos conhecidos

- **Fotos e excluir conta:** excluir uma conta apaga as fotos do banco, mas não os arquivos do Storage. A tela de excluir conta, antes de o app abrir ao público, precisa apagá-los (ADR 0017).
- **Arquivos de foto sem cadastro:** a API do Storage ainda permite, com precisão e mexendo direto nela, deixar arquivos sem cadastro na própria pasta (ADR 0017). A cada conferência da nuvem, contar os arquivos da pasta `photos` sem foto cadastrada; antes de abrir ao público, limpar.
- **GPS das fotos no celular:** o Android novo e o iPhone (na foto tirada na hora) às vezes tiram o GPS antes de entregar a foto ao navegador. Aí, o app só sugere a data.
- **Limite de 1.000 linhas da API:** o mapa, o perfil e "Completar depois" leem as visitas e as fotos pela API, que entrega no máximo 1.000 linhas por pedido (`max_rows`). Acima disso, os números e a lista sairiam errados. Está longe na beta; resolver com paginação ou uma função do banco antes de chegar perto.
- **Espaço no plano grátis:** o banco da nuvem tem 500 MB e já usa 357 MB (17/12/2026), quase tudo nos contornos de cidades e países. Os contornos do mapa de países ficam num arquivo do app, fora do banco (ADR 0016).
- **Captcha e branches novas:** as variáveis da Vercel valem para todo preview, mas o widget do Turnstile só aceita os endereços cadastrados. No preview de uma branch nova, o login fica bloqueado até o endereço dela entrar no widget.
- **Certificado do banco:** o script `pipelines/preparar-nuvem.ps1` exige conexão criptografada, mas não confere o certificado do servidor (`verify-full`). Para a produção (Fatia 10), baixar o certificado do Supabase e conferir.
- **Testes do banco na nuvem:** `npx supabase test db --linked` falha por permissão (o usuário temporário da CLI não tem as permissões do `postgres`). Use o script, com a senha digitada pelo Victor.
- **Pausa do Supabase** depois de 7 dias sem uso.
- **Limite de login por IP:** com o login pelo servidor, todas as pessoas dividem o limite do IP da Vercel. Está no portão do beta.
- **PC com pouca memória e pouco disco:** em 04/12/2026, com Chrome, VS Code e Docker abertos, o banco local, o build e o Playwright rodaram, um de cada vez. O disco já chegou a 0,7 GB livres: confira antes de tarefas pesadas. Em 15/12/2026, a memória acabou durante os testes do banco e o Docker travou; só reiniciar o Windows resolveu.
- **Qualidade da base:** há lugares sem categoria cujo nome é um perfil de rede social (um @ de Instagram, por exemplo), e um deles aparece no "Perto de você" do centro de JF. É tarefa para o `curador-da-base`.

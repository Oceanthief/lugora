# Roadmap do Lugora

Este roadmap transforma o documento de visão (`docs/visao/`) em passos de construção. Cada passo é uma **fatia vertical**: uma funcionalidade completa, da tela ao banco, que termina com algo que você consegue ver e usar no localhost. É o contrário de fazer todas as telas primeiro e o banco depois.

**Como usar:**

- No Claude Code, `/fatia N` começa a fatia N, e `/fechar-fatia` encerra a fatia atual. Os prompts prontos de cada fatia estão em [prompts.md](prompts.md).
- Status de cada fatia: **a fazer**, **em andamento** ou **concluída**. Só uma fica em andamento por vez. Uma fatia que só espera uma escolha sua fica **pausada** enquanto outra anda.
- Tamanho: **P** (pequena), **M** (média) ou **G** (grande). Se uma fatia passar de duas semanas no seu ritmo, quebre em duas (por exemplo, 4a e 4b) e registre aqui.
- Ideia nova não muda este arquivo: vai para `docs/ideias-para-depois.md` (skill `ideia`). O roadmap só muda quando uma ideia é promovida.

## Visão geral

O projeto anda em duas trilhas paralelas, como decidido na seção 2.1 do documento:

- **Trilha A, comportamento:** a Fase 0 (teste concierge). Quase sem código, valida se as pessoas registram lugares sem cobrança.
- **Trilha B, produto:** as fatias abaixo.

As duas se encontram no **portão do beta**, depois da Fatia 10.

| Fatia | Nome | O que você vê no fim | Tam. | Depende de | Status |
| --- | --- | --- | --- | --- | --- |
| 0 | Esqueleto no localhost | App com navegação, telas de exemplo e mapa de JF | M | — | concluída |
| 1 | Direção visual | Três estilos lado a lado em `/estilos`; você escolhe um | P | 0 | concluída |
| 2 | Banco local e contas | Entrar, fazer o cadastro e ver o próprio perfil | G | 0 | concluída |
| 3 | Base de lugares de JF e busca | Buscar "poleiro" e ver as duas unidades, sem duplicatas | M | 2 | concluída |
| 4 | Registro rápido e mapa | Registrar uma visita e ver o ponto no mapa | G | 3 | concluída |
| 4.1 | Protótipos visuais (curta) | Mapa, perfil e feed com fotos, nos temas claro e escuro, para escolher antes de implementar | P | 4 | concluída |
| 4.2 | Nuvem de homologação (curta) | Entrar pelo celular com o código do e-mail e registrar com "Perto de você" | P | 4 | concluída |
| 4.3 | "Quero ir" de verdade (curta) | Salvar um lugar com o link de onde você viu, e só você ver a lista | P | 4 | concluída |
| 5 | Lugares novos e sinalizações | Criar um lugar e sinalizar "fechou" | M | 4 | concluída |
| 6 | Cidades já visitadas e abas do mapa | Marcar Paris e ver a França pintada | M | 4 | concluída |
| 7 | Fotos | Foto salva sem metadados e "completar depois" | M | 4 | concluída |
| 8 | Perfil, estatísticas e privacidade | O próprio perfil e o perfil visto por outra pessoa | G | 6, 7 | em andamento |
| 9 | Seguir e feed | Seguir alguém e ver só o que é permitido | M | 8 | em andamento |
| 10 | Atualização da base e preparação do beta | O app no ar, instalado no celular | G | 9 | a fazer |

A ordem segue a seção 15 do documento ("Ordem sugerida das fatias"), com três acréscimos: o esqueleto (Fatia 0), a direção visual (Fatia 1) e a preparação do beta (Fatia 10).

As fatias curtas 4.1, 4.2 e 4.3 entraram na volta ao projeto, em 03/12/2026 (ver `docs/estado-do-projeto.md`). A ordem combinada é 4.1, 4.2, 4.3 e depois a Fatia 5.

## Definição de pronto (vale para toda fatia)

- [ ] Critérios de aceite cobertos por testes automatizados. Quando não der para automatizar, a verificação manual fica registrada no PR.
- [ ] Em `web/`: `npm run lint`, `npm run typecheck`, `npm test` e `npm run build` passando.
- [ ] Se mexeu no banco: migração nova, `npx supabase db reset` e `npx supabase test db` passando.
- [ ] Telas conferidas em 390 × 844 e 1280 × 800, com prints no PR.
- [ ] Revisor de privacidade rodado, se a fatia mexe em dados de usuário.
- [ ] Roadmap, `CLAUDE.md` (se os comandos mudaram) e ADRs atualizados.
- [ ] PR aberto, CI verde e merge na `main`.

---

## Fase 1: fundação e MVP

### Fatia 0: Esqueleto no localhost

**Status:** concluída · **Tamanho:** M

**Objetivo:** ter o app rodando no localhost com a "casca" do Lugora (navegação, telas com dados de exemplo e o mapa), sem banco de dados. Rápido de construir, para você começar a reagir ao produto.

**Você vai ver:** em http://localhost:3000, uma barra inferior com Mapa, Feed, Registrar (botão central), Quero ir e Perfil. Na aba Mapa, Juiz de Fora com alguns pontos fictícios. Na aba Registrar, o formulário de registro rápido (ainda sem salvar). Na aba Perfil, estatísticas de exemplo. Tudo funcionando no celular, pela rede Wi-Fi.

**Ler antes:** [1. O essencial](visao/01-o-essencial.md) · [5. Princípios](visao/05-principios-do-produto.md) · [10. Arquitetura](visao/10-arquitetura-e-stack.md) · [13. Acessibilidade e design](visao/13-acessibilidade-e-design.md) · ADRs [0001](decisoes/0001-stack.md), [0002](decisoes/0002-estrutura-do-repositorio.md) e [0003](decisoes/0003-idioma-do-codigo.md)

**Tarefas:**

- [x] Aceitar (ou ajustar) os ADRs 0001 a 0003.
- [x] Criar `web/` com `create-next-app`: TypeScript, Tailwind, App Router, ESLint, pasta `src/`, npm, sem iniciar outro repositório git.
- [x] Scripts no `package.json`: `dev`, `build`, `lint`, `typecheck` (`tsc --noEmit`) e `test` (Vitest).
- [x] Layout mobile-first com a barra inferior e as rotas `/mapa`, `/feed`, `/registrar`, `/quero-ir` e `/perfil`.
- [x] Dados fictícios num único arquivo (`web/src/lib/mock-data.ts`), para serem trocados pelo banco depois.
- [x] Mapa com MapLibre GL JS e OpenFreeMap, centrado em Juiz de Fora, com atribuição visível e pontos fictícios.
- [x] Textos da interface em `web/src/content/pt-BR.ts`.
- [x] Manifesto PWA (nome Lugora, ícone provisório), para o app poder ser instalado no celular.
- [x] Um teste Vitest de exemplo: formatar a nota 4.5 como "4,5".
- [x] CI verde no GitHub (`.github/workflows/ci.yml`, job "web").
- [x] Ver no celular: `npm run dev` e abrir `http://IP-do-PC:3000`, com o celular na mesma rede Wi-Fi (o IP certo está explicado no `CLAUDE.md`). Se o Next avisar sobre origem cruzada, configurar `allowedDevOrigins`.
- [ ] (Recomendado) Conectar o repositório à Vercel com Root Directory = `web`. Cada PR ganha um link de preview em HTTPS.

**Aceite:**

- Dado o app rodando, quando abro `/` no celular, então caio no mapa de JF, e a barra inferior troca de tela sem recarregar a página.
- Dado o mapa, quando dou zoom, então a atribuição do OpenStreetMap continua visível.
- Dado o PR aberto, então a CI roda lint, tipos, testes e build, e passa.

**Fora do escopo:** banco, login, salvar dados, identidade visual final.

**Você vai aprender:** como o App Router transforma pastas em rotas; Server × Client Components; Tailwind; manifesto PWA; mapas com *vector tiles*; o que a CI faz em cada PR.

---

### Fatia 1: Direção visual

**Status:** concluída · **Tamanho:** P

**Objetivo:** escolher a identidade visual antes de construir as telas de verdade, comparando opções reais no navegador em vez de imaginar.

**Você vai ver:** em http://localhost:3000/estilos, três direções visuais lado a lado. Cada uma mostra paleta, tipografia, botões, o card de uma visita, a barra de navegação e o mapa com as quatro faixas de cor da seção 7.4. Você escolhe uma, ou pede uma mistura.

**Ler antes:** [13. Acessibilidade e design](visao/13-acessibilidade-e-design.md) · [7.4 Mapa](visao/07-regras/04-mapa.md) · `docs/design/referencias/`

**Tarefas:**

- [x] Colocar em `docs/design/referencias/` de 3 a 6 prints de apps que você gosta, cada um com uma linha dizendo o quê (o Claude Code lê imagens).
- [x] Instalar o plugin `frontend-design` (ver o guia de início).
- [x] Gerar as três direções na rota `/estilos`.
- [x] Escolher uma e transformá-la em tokens (cores claro/escuro, tipografia, espaçamento, raios) no tema do Tailwind. Escolhida: C. Luz de poste (ADR 0007).
- [x] Paleta sequencial do mapa em 4 níveis, com variação de luminosidade e segura para daltônicos.
- [x] Registrar a escolha em `docs/design/identidade.md` e aplicar os tokens nas telas da Fatia 0.
- [x] Remover a rota `/estilos`.

**Aceite:**

- Contraste de texto de pelo menos 4,5:1 nos dois temas.
- Os 4 níveis do mapa continuam distinguíveis com o simulador de daltonismo do Chrome (DevTools › Rendering › Emulate vision deficiencies).
- Nenhuma cor fixa fora dos tokens.

**Fora do escopo:** logotipo final (pode ser provisório).

**Você vai aprender:** design tokens; tema claro e escuro; contraste (WCAG); paletas sequenciais.

---

### Fatia 2: Banco local e contas

**Status:** concluída · **Tamanho:** G

**Objetivo:** Supabase rodando no seu computador, com as primeiras tabelas, login e cadastro, e as regras de acesso testadas desde o início.

**Você vai ver:** o botão "Entrar". Você entra com e-mail (o Supabase local captura o e-mail de teste numa caixa própria), passa pelo cadastro e vê o perfil com o seu @ e a sua cidade. No Studio (http://127.0.0.1:54323), as tabelas e as políticas de acesso.

**Ler antes:** [8. Modelo de dados](visao/08-modelo-de-dados.md) · [9. Privacidade](visao/09-privacidade-seguranca-e-lgpd.md) · [7.3 Cidade e país](visao/07-regras/03-cidade-e-pais.md) · [Glossário](glossario.md)

**Pré-requisito:** Docker Desktop instalado e rodando (ver o guia de início). Se o computador não aguentar o Docker, use um projeto Supabase de desenvolvimento na nuvem e registre a escolha num ADR.

**Tarefas:**

- [x] `npx supabase init` na raiz e `npx supabase start`.
- [x] Migrações de `profiles`, `profiles_private`, `consents`, `countries`, `cities` e `app_parameters`, com PostGIS. As outras tabelas entram nas fatias que precisam delas.
- [x] A cidade de residência e as configurações ficam em `profiles_private`, que só o dono lê. Motivo: o RLS protege linhas, não colunas; se `home_city_id` ficasse em `profiles`, quem pode ver o perfil veria a cidade.
- [x] Pipeline de carga dos limites do Overture (tema divisions): todos os países e as cidades do Brasil, em `pipelines/overture/` (ADR 0008).
- [x] Login por e-mail, com código de 6 dígitos (ADR 0009). Login com Google fica para a Fatia 10, porque exige criar credenciais no Google Cloud Console.
- [x] Cadastro: confirmação de 18+, consentimentos por finalidade (seção 9.1), nome, @ e cidade onde mora (privada). A política de privacidade é um rascunho em `/privacidade`, a revisar antes de abrir ao público.
- [x] RLS em todas as tabelas, com testes pgTAP: o usuário lê e edita o próprio perfil e não lê a cidade de residência de outra pessoa.
- [x] `supabase/seed.sql` com 3 usuários: Victor Ramos (nome do autor, autorizado por ele), Duda Freitas e Gabriel Santos (fictícios), todos com e-mail `@example.com`.
- [x] CI: job "database" rodando `supabase test db`.
- Criar um projeto Supabase de homologação na nuvem, aplicar as migrações e ligá-lo ao preview da Vercel ficou para a Fatia 4, por decisão do Victor: é lá que ele passa a ser obrigatório, para testar o GPS no celular.

**Aceite:**

- Dado o usuário A logado, quando ele consulta a API pedindo o perfil de B, então `home_city_id` não vem (teste pgTAP).
- Dado o cadastro sem a confirmação de 18+, então não é possível concluir.
- Dado `npx supabase db reset`, então o banco é recriado do zero com o seed e todos os testes passam.

**Fora do escopo:** excluir e exportar conta (Fatia 8), seguir (Fatia 9).

**Você vai aprender:** migrações; RLS na prática; pgTAP; como funciona o login (sessão, cookies, OAuth); variáveis de ambiente; Docker.

---

### Fatia 3: Base de lugares de JF e busca

**Status:** concluída · **Tamanho:** M

**Objetivo:** carregar os 19.459 lugares de Juiz de Fora com as regras D1 a D4 e ter uma busca boa.

**Você vai ver:** na tela Registrar, digitando "poleiro", aparecem as **duas** unidades do Poleiro do Galo (a 2,5 km uma da outra), cada uma com endereço e distância. Digitando "viva gula", aparece **um** resultado, porque os dois registros no mesmo ponto foram mesclados. Condomínios não aparecem como lugares para visitar.

**Ler antes:** [7.2 Base de lugares (D1 a D5)](visao/07-regras/02-base-de-lugares-importacao-e-deduplicacao.md) · [10. Arquitetura (pipeline)](visao/10-arquitetura-e-stack.md) · [ADR 0004](decisoes/0004-base-de-lugares-overture.md) · `pipelines/overture/README.md`

**Tarefas:**

- [x] Migrações de `places`, `category_map` e `overture_imports`.
- [x] Popular `category_map` com os grupos visitáveis (D3) e as categorias sensíveis (D5, ampliadas no ADR 0010).
- [x] `pipelines/overture/importar_lugares.py`: lê o snapshot, aplica a limpeza (D3), deduplica (D4), importa tudo sem corte de confiança (D1), sem e-mails nem telefones, e registra a execução em `overture_imports`.
- [x] Testes `pytest` da limpeza e da deduplicação, com os casos reais do diagnóstico.
- [x] Função SQL de busca: semelhança de nome (extensão `pg_trgm`), distância, visitas no Lugora e confiança, nessa ordem (D1). No empate do texto, o visitável vem antes do serviço (decisão do Victor). As visitas entram na ordenação na Fatia 4, quando existirem.
- [x] Tela de busca dentro de Registrar.

**Aceite:**

- Dada a importação, quando rodo duas vezes a mesma versão, então nada duplica (idempotência).
- Dado o texto "poleiro", então aparecem 2 resultados, com endereços diferentes (filiais não são mescladas).
- Dado o texto "viva gula", então aparece 1 resultado (os 2 registros no mesmo ponto foram mesclados pela D4).
- Dado "Santiago Lanches" (confiança 0,29), então ele aparece na busca pelo nome.
- Dado um lugar com nome "Condomínio …", então ele não aparece como visitável.

**Fora do escopo:** criar lugar novo (Fatia 5), atualização mensal (Fatia 10).

**Você vai aprender:** ETL de verdade; busca por similaridade (trigramas); índices geográficos; idempotência.

---

### Fatia 4: Registro rápido de visita e mapa

**Status:** concluída · **Tamanho:** G

**Objetivo:** o coração do produto. Registrar uma visita em menos de 20 segundos e vê-la no mapa.

**Você vai ver:** você registra o Santiago Lanches com data, nota 4,5 e a ocasião "Com amigos", e o ponto aparece no mapa, na aba Minha cidade. Logado como outro usuário de teste, a visita só aparece depois do atraso de publicação.

**Ler antes:** [7.1 Visita](visao/07-regras/01-visita-registro.md) · [7.4 Mapa](visao/07-regras/04-mapa.md) · [7.5 Publicação](visao/07-regras/05-publicacao-visibilidade-e-atraso.md) · [7.8 Ocasiões](visao/07-regras/08-ocasioes-e-etiquetas.md) · [9. Privacidade (9.3 a 9.5)](visao/09-privacidade-seguranca-e-lgpd.md)

**Tarefas:**

- [x] Migrações de `visits`, `tags`, `visit_tags` e `trips` (o básico), com RLS. Também `follows`, mínimo e sem escrita pela API, para testar a visibilidade "seguidores".
- [x] Fluxo de registro rápido: lugar, data (hoje por padrão), nota de 0,5 a 5 e até 3 ocasiões.
- [x] `is_resident` gravado no momento da visita.
- [x] Regras de publicação (7.5): Minha cidade 24 h depois; viagem ao encerrar; "publicar agora" com aviso; lugar sensível nasce "só eu". A hora e a moradia não saem pela API (ADR 0011).
- [x] Projeto Supabase de homologação criado, com as migrações até a Fatia 4. O resto da nuvem foi para a Fatia 4.2 (decisão de 03/12/2026): o login por código na nuvem, que depende de um e-mail próprio, e o preview da Vercel funcionando.
- [x] Limite de requisições (seção 9.4), incluindo a leitura de polígonos em `cities` e `countries` (achado da revisão da Fatia 2). Pronto e conferido por HTTP no banco local (ADR 0012). A conferência na homologação foi para a Fatia 4.2.
- [x] "Lugares perto de mim" pelo GPS, pronto no localhost, com teste de fluxo. O teste no celular, que precisa de HTTPS, foi para a Fatia 4.2.
- [x] Busca ordenada também pelas pessoas distintas com visita pública (aprovada em 03/12/2026).
- [x] Mapa com os pontos visitados, as abas Viagens e Minha cidade, e as faixas de cor por lugares distintos (7.4).
- [x] Primeiro teste de fluxo com Playwright: registrar uma visita do começo ao fim.
- [x] Teste de fluxo da troca de conta, na mesma aba e com uma aba antiga aberta: a busca, o rascunho, a posição e o cadastro pela metade não passam para a pessoa seguinte (achados da revisão da Fatia 3, conferidos até agora com scripts fora do repositório).

**Aceite:** testes de aceitação 1, 2, 3, 4 e 5 da seção 9.5, mais:

- Dado um registro, quando cronometro do toque em Registrar até salvar, então leva menos de 20 segundos. (O teste de fluxo mede o tempo do app. O tempo de uma pessoa no celular passou para a Fatia 4.2, porque pela Wi-Fi o celular não tem GPS.)
- Dadas duas visitas ao mesmo lugar, então o mapa conta 1 lugar distinto.

**Fora do escopo:** fotos (Fatia 7), criar lugar (Fatia 5), feed (Fatia 9).

**Você vai aprender:** formulários com validação; regras de negócio testáveis; consultas geográficas; testes de ponta a ponta.

---

### Fatia 4.1: Protótipos visuais (curta)

**Status:** concluída em 16/12/2026 (PR #21 e PR #28) · **Tamanho:** P

**Objetivo:** ver o Lugora com cara de app pronto antes de implementar as telas das Fatias 7 a 9. Nada aqui vai para o banco.

**Você vai ver:** numa página temporária, como a `/estilos` da Fatia 1, as telas de mapa, perfil e feed com fotos, nos temas claro e escuro, no celular e no computador. Você escolhe o que entra.

**Ler antes:** [identidade visual](design/identidade.md) · [referências](design/referencias/README.md) · [auditoria de 03/12/2026](auditorias/2026-12-03.md), seção "Para ficar apresentável"

**Tarefas:**

- [x] Mapa: pinos com foto e nota, a nota sem ficar coberta pelos ícones do mapa, e o estilo escuro do mapa no tema escuro (hoje a interface escurece e o mapa continua claro).
- [x] Perfil de diário: capa, avatar, bio, quatro lugares favoritos e as abas Diário, Listas e Quero ir.
- [x] Feed com carrosséis: amigos recentes, em alta na cidade e seus últimos lugares, só com dados fictícios.
- [x] Telas no computador que aproveitem a largura (hoje são uma coluna de celular no meio da tela).
- [x] Carregamento no formato do conteúdo (hoje aparece só "Carregando seu perfil...").
- [x] Fotos nos protótipos. As que o Victor reuniu são de outros autores, então serviram só para a comparação, no PC: não entraram no repositório nem no site. Para publicar telas com foto (README, portfólio), ainda faltam fotos próprias ou com licença.
- [x] Escolher uma direção para cada tela, registrar e tirar a página do app.

**Escolhido em 16/12/2026.** Os detalhes estão em [identidade.md](design/identidade.md#direções-das-próximas-telas):

| Tela | Escolha | Entra na |
| --- | --- | --- |
| Mapa | Pílulas com a nota (B) sobre o mapa calmo da A, escuro no tema escuro, com os nomes dos bairros mais claros | Fatia 6 |
| Perfil | Capa, favoritos e diário em lista (A) | Fatia 8 |
| Feed | Lista do mais recente (A), com o "Em alta" também no celular | Fatia 9 |

A página temporária `/prototipos` saiu do app e fica no histórico do git (commit `ded2e3a`).

**Decidido em 04/12/2026.** Três pontos dos protótipos estão fora da visão v0.5.1, e o Victor aprovou os três:

- capa, bio e quatro favoritos no perfil (entra na Fatia 8);
- "em alta na cidade" no feed (entra na Fatia 9);
- a barra de navegação fica embaixo também no computador.

**Aceite:** você escolhe uma direção para cada tela, e a escolha fica registrada em `docs/design/identidade.md`.

**Fora do escopo:** salvar fotos de verdade (Fatia 7), perfil e feed com dados reais (Fatias 8 e 9).

---

### Fatia 4.2: Nuvem de homologação (curta)

**Status:** concluída em 15/12/2026 (PR #26) · **Tamanho:** P

**Objetivo:** o Lugora no ar, no preview da Vercel, para usar no celular com GPS e instalar.

**Você vai ver:** pelo celular, você entra no preview com o código que chega no seu e-mail, registra uma visita pelo "Perto de você" e vê o ponto no mapa.

**Ler antes:** [ADR 0009](decisoes/0009-login-por-codigo.md) · [ADR 0012](decisoes/0012-protecao-da-api-antes-da-nuvem.md) · [ADR 0013](decisoes/0013-captcha-no-login.md) · [9.4 Segurança](visao/09-privacidade-seguranca-e-lgpd.md) · [guia da nuvem](guia-da-nuvem.md)

**Tarefas:**

- [x] Você: criar a conta no Resend e a chave de envio, e cadastrar o SMTP no painel do Supabase. Já estava feito. Sem domínio, o Resend só entrega para o e-mail da conta; com outro endereço, o Auth registra o erro 550 e a tela mostra "Não conseguimos enviar o código".
- [x] Reativar o projeto de homologação (o plano grátis pausa depois de 7 dias sem uso) e aplicar as migrações que faltam. Entraram as duas que faltavam, em 15/12/2026.
- [x] Enviar a configuração do login por código: templates, validade, limites e confirmação de e-mail (ADR 0009). A nuvem mandava códigos de 8 dígitos; agora são 6. A confirmação de e-mail ficou igual à do PC, e a conta criada na nuvem não tem senha guardada.
- [x] Carregar países, cidades e lugares de JF na nuvem, pelo seu terminal, com o script `pipelines/preparar-nuvem.ps1`: 219 países, 5.571 cidades e 19.419 lugares. O banco ficou com 317 MB dos 500 MB do plano grátis.
- [x] Variáveis da Vercel no ambiente Preview: o endereço e a chave publicável do projeto de homologação, mais a chave do site do Turnstile.
- [x] Limite de requisições na homologação (ADR 0012), conferido em duas partes: os 345 testes do banco passaram na nuvem, incluindo os que provam o 429 depois de 60 escritas, e uma escrita feita pelo app no preview apareceu no contador da nuvem. Não foram disparadas 61 escritas de verdade pela API.
- [x] "Lugares perto de mim" no celular, pelo preview em HTTPS. A busca por texto também funcionou.
- [x] Você: cronometrar um registro no celular, do toque em Registrar até salvar: menos de 20 segundos. Veio da Fatia 4.
- [x] Captcha no login por código (Cloudflare Turnstile, ADR 0013; auditoria de 15/12, S1). Um pedido de código sem token e outro com token falso foram recusados (`captcha_failed`). Os botões do login esperam a Cloudflare liberar o token, para o celular não enviar antes da hora.

**Aceite:**

- Dado o preview no celular, quando entro com o código do e-mail, então chego ao meu perfil.
- Dado o GPS ligado no celular, quando toco em "Usar minha localização", então vejo os lugares perto de mim.
- Dada uma pessoa logada na homologação, quando passa do limite de escritas, então recebe 429.

**Fora do escopo:** domínio próprio e limite do login dividido entre todos (portão do beta).

---

### Fatia 4.3: "Quero ir" de verdade (curta)

**Status:** concluída em 16/12/2026 (PR #27) · **Tamanho:** P

**Objetivo:** a aba Quero ir deixa de ser demonstração. Você salva os lugares que quer conhecer, com o link de onde os viu.

**Você vai ver:** você busca "poleiro", salva no Quero ir com um link do Instagram e vê o lugar na aba, com o link. Logado como outra pessoa, a sua lista não aparece.

**Ler antes:** [7.14 Quero ir e listas](visao/07-regras/14-quero-ir-e-listas.md) · [6.1 Escopo do MVP](visao/06-fases-e-escopo.md) · [9. Privacidade (9.3 a 9.5)](visao/09-privacidade-seguranca-e-lgpd.md)

**Tarefas:**

- [x] Migrações de `lists` e `list_items` (glossário), com RLS. A lista "Quero ir" é privada: só a dona lê e altera. Feito: `20261215180305_create_lists`, com 25 testes de banco.
- [x] Adicionar pela busca de lugar, com o link "onde eu vi" opcional (TikTok, Instagram, YouTube ou Google Maps), validado. O app confere o site; o banco confere o https, os espaços e o tamanho.
- [x] Tirar um lugar da lista.
- [x] A aba `/quero-ir` com os dados reais, no lugar da demonstração.
- [x] Teste de fluxo: salvar, ver na lista e tirar. Também confere que outra pessoa não vê a lista.

**Aceite:**

- Dado um lugar no Quero ir da pessoa A, quando a pessoa B consulta a API, então não vê nada. Coberto por `23_lists_test.sql` e pelo teste de fluxo `quero-ir.spec.ts`.
- Dado um link de origem, então ele aparece no item e abre em outra aba. Coberto pelo teste de fluxo e conferido pelo Victor no celular, em 16/12/2026.

**Fora do escopo:** listas públicas de curadoria e aviso quando alguém que você segue visitar um lugar da sua lista (Fase 2); compartilhar direto do Android para o app.

---

### Fatia 5: Lugares novos e sinalizações

**Status:** concluída em 16/12/2026, em duas entregas (PR #29 e PR #30) · **Tamanho:** M

**Objetivo:** quando o lugar não existe na base, criar sem duplicar; quando fechou, o próprio usuário avisar.

**Você vai ver:** você cria "Bar Teste" a 30 m de um lugar com nome parecido, e o app pergunta "Você quis dizer…?". Como outro usuário, você vê o selo "não verificado". Com dois usuários sinalizando "fechou", o lugar some da busca e continua no histórico de quem visitou.

**Ler antes:** [7.2 Base de lugares (D2, D3, D4, D6)](visao/07-regras/02-base-de-lugares-importacao-e-deduplicacao.md)

**Tarefas:**

**Entrega 1, criar lugar** ([ADR 0014](decisoes/0014-criacao-de-lugares.md)):

- [x] Criar lugar dentro do registro, com checagem de duplicata num raio de 150 m (D4) e limite de 5 por dia. Migração `20261216125309_create_places_from_app`. O lugar nasce junto com a visita.
- [x] Verificação (D6): GPS a até 100 m, segunda visita de outra pessoa ou usuário de confiança.
- [x] O lugar novo e a confirmação da segunda pessoa só aparecem para os outros no prazo de publicação das visitas (aprovado pelo Victor em 16/12/2026).
- [x] Testes: 71 de banco, 35 de lógica e 3 de fluxo.

**Entrega 2, sinalizações:**

- [x] Migração de `place_flags` (`20261216141012_create_place_flags`). Sinalizações: fechou de vez, fechou temporariamente, mudou de endereço, categoria errada, duplicado.
- [x] Regras de fechamento (D2) e de correção de categoria (D3). Mudança aprovada pelo Victor em 16/12/2026: lugar que nunca teve visita no Lugora só fecha com 2 sinalizações de pessoas diferentes. O fechamento com 1 só vale para lugar que já teve visita, mas nenhuma nos últimos 6 meses. Só sinaliza quem tem pelo menos 3 visitas.
- [x] "Informar problema" em Registrar, abaixo do lugar escolhido, e no Quero ir. Selo "Fechado" no Quero ir, na lista e no balão do mapa.
- [x] Testes de cada regra: 66 de banco, 13 de lógica, 1 da importação e 1 de fluxo, com duas pessoas.
- [x] Conferido pelo Victor no celular, pelo preview, e na nuvem, só com leitura: um lugar criado, a terceira visita e um aviso enviado.

**Aceite:**

- Dado um lugar com 2 sinalizações "fechou de vez" de usuários diferentes, então ele sai da busca e mantém o selo "fechado" no histórico.
- Dada uma visita nova depois de uma sinalização pendente, então a pendência é cancelada.
- Dado um usuário com menos de 3 visitas, então ele não consegue sinalizar.

**Fora do escopo:** painel de moderação.

**Você vai aprender:** *entity resolution* na prática; regras de confiança; máquinas de estado simples (pendente → ativo → fechado).

---

### Fatia 6: Cidades já visitadas e abas do mapa

**Status:** concluída em 17/12/2026, em três entregas (PRs #31, #32 e #33) · **Tamanho:** M

**Objetivo:** o mapa já pintado no primeiro minuto (seção 7.4, camada 1) e o mapa de países.

**Você vai ver:** no primeiro acesso, você marca as cidades onde já esteve, sem precisar registrar lugar. Ao marcar Paris e Lisboa, França e Portugal aparecem pintados, e a cor esquenta conforme os lugares distintos.

**Ler antes:** [7.3 Cidade e país](visao/07-regras/03-cidade-e-pais.md) · [7.4 Mapa](visao/07-regras/04-mapa.md)

**Tarefas:**

**Entrega 1, "Já estive":**

- [x] Fonte da lista mundial de cidades ([ADR 0015](decisoes/0015-cidades-do-mundo.md)): 87.968 cidades do Overture, como pontos, escolhidas por relevância.
- [x] Migração de `marked_cities` (`20261216191438_create_marked_cities`). Só a própria pessoa vê as cidades que marcou. O ano é opcional.
- [x] Tela "Já estive" no fim do cadastro (dá para pular) e no perfil, onde entra também o ano. As cidades marcadas aparecem no mapa e na lista, com uma cor mais clara que a de 1 lugar registrado.
- [x] Estatísticas: a cidade marcada conta em cidades e países, mas não em lugares e visitas.
- [x] Carregar as cidades do mundo na nuvem (o Victor rodou o script, com a senha do banco) e testar no celular. Na nuvem: 87.968 cidades do exterior, 357 MB de 500 MB. No celular, o Victor marcou 8 cidades do Brasil e pôs o ano numa delas; a busca do exterior foi conferida pelos testes de fluxo e pelos dados da nuvem.

**Entrega 2, visual do mapa:**

- [x] Visual do mapa escolhido na Fatia 4.1: pílulas com ícone e nota, mapa escuro no tema escuro, nomes de bairro legíveis e a lista à esquerda no computador. Inclui refazer as cores fixas do mapa (`mapColors`) e conferir o contraste nos dois temas. [Detalhes](design/identidade.md#mapa-fatia-6). O cartão do lugar escolhido ainda não tem foto (Fatia 7).

**Entrega 3, mapa de países:**

- [x] Mapa de países (polígonos simplificados) com camada 1 (amplitude) e camada 2 (profundidade), só na aba Viagens ([ADR 0016](decisoes/0016-mapa-de-paises.md)). Os contornos ficam num arquivo do app, gerado pelo pipeline: 252 países e territórios, 164 KB comprimidos. As faixas dos países (1, 2 a 10, 11 a 30, 31 ou mais) entram em `app_parameters` (`20261217133503_add_country_levels`). A lista de Viagens agrupa as cidades por país, e a legenda ganha uma linha para os países.
- [x] Territórios e áreas em disputa (decisões do Victor, 17/12/2026): o território conta como país à parte (Porto Rico separado dos EUA). A área em disputa (Cisjordânia, Golã) conta como cidade, mas não como país, e aparece com o aviso "(área em disputa)"; o Kosovo conta como país.
- [x] Aplicar a migração na nuvem, com o SQL aprovado pelo Victor, e testar no celular. Na nuvem, `map_country_levels` = `[1, 2, 11, 31]` e o banco segue com 357 MB. No celular, o Victor marcou uma cidade de Portugal e uma da Cisjordânia: Portugal ficou pintado, e a Cisjordânia apareceu na lista com o aviso, sem cor e sem contar como país.

**Aceite:**

- Dado um usuário novo, quando ele marca 3 cidades no cadastro, então o mapa já aparece pintado no primeiro acesso.
- Dadas visitas repetidas ao mesmo lugar, então a profundidade não aumenta.

**Fora do escopo:** hexágonos H3 e imagem para story (Fase 2).

**Você vai aprender:** dados geográficos em camadas; polígonos × pontos; escolher dados pelo custo e pela licença.

---

### Fatia 7: Fotos

**Status:** concluída em 22/12/2026, em duas entregas (PRs #34 e #35) · **Tamanho:** M

**Objetivo:** fotos nas visitas, com privacidade garantida e sem travar o registro rápido.

**Você vai ver:** você sobe uma foto com GPS nos metadados, e o app sugere a data e o lugar a partir dela. A foto salva não tem metadado nenhum. A tela "Completar depois" lista as visitas sem foto.

**Ler antes:** [7.6 Fotos](visao/07-regras/06-fotos.md) · [7.7 Galeria (só o consentimento)](visao/07-regras/07-galeria-do-lugar-fase-2.md) · [9. Privacidade](visao/09-privacidade-seguranca-e-lgpd.md)

**Tarefas:**

**Entrega 1, foto no registro:**

- [x] Bucket no Supabase Storage, com política de acesso por pasta do usuário. A pasta `photos` é privada, só aceita WebP de até 2 MB e só recebe arquivo de foto já cadastrada (`20261217200015_create_photos`).
- [x] Rota no servidor do app que recodifica em WebP sem metadados, gera a miniatura e envia com a sessão do usuário. Sem `service_role`. Quem lê a data e o GPS para sugerir é o navegador, que também reduz a foto antes de enviar, porque a Vercel recusa pedidos acima de 4,5 MB ([ADR 0017](decisoes/0017-envio-de-fotos.md)).
- [x] Até 3 fotos por visita, até 10 MB cada (`photo_max_per_visit` e `photo_max_upload_mb`). Texto alternativo opcional, até 250 letras.
- [x] Campo `show_in_gallery` (consentimento por foto), já pensando na galeria da Fase 2: ligado em visita pública, e o banco desliga nas outras.
- [x] Sugestões da foto: a data entra no campo, e o GPS lista os lugares perto de onde ela foi tirada, só com o consentimento de localização (decisão do Victor, 17/12/2026).
- [x] Aplicar a migração na nuvem, com o SQL aprovado pelo Victor, e testar no celular. Na nuvem, a pasta `photos` está privada, com as seis regras de acesso e os dois gatilhos, e o banco segue com 357 MB. No celular, o Victor enviou uma foto e testou a remoção: ficou 1 foto, com a foto e a miniatura em WebP (a maior com 95 KB), e nenhum arquivo sem cadastro.

**Entrega 2, "Completar depois":**

- [x] Tela "Completar depois" (`/perfil/completar`): os lugares sem nenhuma foto, agrupados por cidade, com "Adicionar foto". A foto entra na visita mais recente ao lugar (decisão do Victor, 22/12/2026). A entrada fica no Perfil, com a conta dos lugares sem foto.
- [x] A foto mais recente aparece no cartão do lugar no mapa, com a opção de tirá-la, depois de uma confirmação. A foto só é pedida quando o cartão abre.
- [x] Testado pelo Victor no celular, pelo preview, e conferido na nuvem, só com leitura. Não houve migração nesta entrega. Na nuvem, ficou a foto da Entrega 1, com os dois arquivos, e nenhum arquivo sem cadastro.

**Aceite:** teste de aceitação 8 da seção 9.5 (arquivo salvo sem metadados), automatizado com uma foto de exemplo que tem GPS.

**Fora do escopo:** galeria do lugar (Fase 2), vídeo (Fase 3).

**Você vai aprender:** processamento de imagem no servidor; metadados EXIF; armazenamento com regras de acesso.

---

### Fatia 8: Perfil, estatísticas e privacidade

**Status:** em andamento desde 22/12/2026, em três entregas · **Tamanho:** G

**Objetivo:** o perfil como vitrine pessoal, sem vazar o que a pessoa escondeu, e os direitos da LGPD funcionando.

**Você vai ver:** o seu perfil e, ao lado, o mesmo perfil visto por outro usuário de teste: mapa em resolução grossa, sem o rótulo da sua cidade, e números calculados só com o que ele pode ver. Em Configurações, exportar os dados e excluir a conta de verdade.

**Ler antes:** [7.12 Perfil de viajante](visao/07-regras/12-perfil-de-viajante.md) · [9. Privacidade (9.1 e 9.3)](visao/09-privacidade-seguranca-e-lgpd.md) · [7.4 Mapa](visao/07-regras/04-mapa.md)

**Decisões do Victor (22/12/2026):**

- **Capa:** automática. É a foto do primeiro favorito, e quem vê o perfil só a vê se puder ver essa foto. Sem foto, uma faixa de cor.
- **Aba Listas:** fica para a Fase 2, junto com as listas públicas.
- **Selo "1º a registrar":** entra agora, no banco e no Diário do perfil, com a regra do teste de aceitação 9.

**Tarefas:**

**Entrega 1, Configurações e direitos da LGPD:**

- [x] Tela de Configurações (`/configuracoes`), com a entrada no Perfil.
- [x] Editar o nome do perfil, com as mesmas validações do cadastro (ideia 5, decisão de 15/12/2026). O nome de usuário e a cidade de residência não mudam depois do cadastro: o banco deixa de aceitar a mudança pela API.
- [x] Visibilidade padrão das visitas novas, mostrar a cidade no perfil e os consentimentos opcionais, incluindo retirar o de localização, que a busca usa desde a Fatia 3 (seção 9.1). Cada consentimento vale pela resposta mais recente, na versão atual da política (`set_consent`).
- [x] Exportar meus dados: um arquivo JSON com tudo o que é da pessoa, e as fotos como links que valem por 24 horas ([ADR 0018](decisoes/0018-exportar-e-excluir-a-conta.md)).
- [x] Excluir a conta, digitando o @ para confirmar: os arquivos das fotos saem primeiro, depois a conta e tudo o que é dela. Os lugares que a pessoa criou ficam, sem o nome dela.
- [x] A Política de Privacidade aponta para as Configurações e passa a citar as fotos.
- [x] Aplicar a migração na nuvem, com o SQL aprovado pelo Victor. A migração está na nuvem desde 22/12/2026: as quatro funções só atendem quem está logado, a API não muda mais o @ nem a cidade, e o banco segue com 357 MB. A Entrega 1 entrou na `main` em 22/12/2026 (PR #36), só com os testes automáticos, por decisão do Victor.
- [x] Testar a Entrega 1 no celular. Feito pelo Victor em 22/12/2026, depois do merge: funcionou tudo.

**Entrega 2, perfil público:**

- [x] Perfil de outra pessoa (`/perfil/[username]`), só para quem está logado. Um @ que não existe dá a página não encontrada.
- [x] Perfil próprio × perfil público (9.3): números só com as visitas que quem vê pode ver; mapa público grosso, de cidades e países, sem os pontos dos lugares e sem as cidades marcadas; o rótulo da cidade só com `show_home_city` ligado; eixo Onde a partir do parâmetro `profile_axis_min_visits` (10) de visitas visíveis.
- [x] Funções de agregados que aplicam a regra "só o que quem vê pode ver", num lugar só ([ADR 0019](decisoes/0019-regra-de-visibilidade-compartilhada.md)): `private.visit_visible_to_viewer`, usada pela política de `visits` e por `profile_summary` e `profile_map`.
- [x] "Ver como os outros veem" no perfil próprio (decisão do Victor, 22/12/2026): abre a própria visão pública, com uma faixa explicando o que não aparece.
- [x] Reservar os nomes de usuário `completar` e `ja-estive`, que já são rotas do perfil. Antes de aplicar na nuvem, conferir se alguém os usa.
- [x] Aplicar a migração na nuvem, com o SQL aprovado pelo Victor. A migração `20261222220811_public_profile` está na nuvem desde 23/12/2026, aplicada pelo Victor com `npx supabase db push --remote` (ele refez o `login` e o `link` da CLI). A Entrega 2 entrou na `main` em 23/12/2026 (PR #39), só com os testes automáticos, por decisão do Victor. O teste no celular fica para quando o preview da `fatia/08-visual-do-perfil` entrar no Turnstile.

**Entrega 3, visual do perfil:**

- [x] Visual do perfil escolhido na Fatia 4.1: topo com capa, favoritos, e as abas Diário (lista por mês) e Quero ir. A aba Quero ir só aparece para a dona, porque a lista é privada. No computador, o topo vira uma coluna fixa à esquerda. [Detalhes](design/identidade.md#perfil-fatia-8).
- [x] Capa, bio e quatro lugares favoritos (decisão de 04/12/2026, Fatia 4.1). Quem vê o perfil de outra pessoa só vê os favoritos que vêm de visitas que pode ver. A bio se edita nas Configurações; os favoritos, em `/perfil/favoritos` (o @ `favoritos` fica reservado). O limite é o parâmetro `profile_max_favorites` (4).
- [x] As fotos no Diário, para quem pode ver a visita: a política de `photos` e a do Storage passam a seguir a de `visits` (ADR 0019).
- [x] Selo "1º a registrar" no Diário, pela função `first_to_register_visits`. Em visita que os outros não podem ver, eles não veem o selo (teste de aceitação 9).
- [x] Aplicar a migração na nuvem, com o SQL aprovado pelo Victor. A migração `20261222235324_profile_visual` está na nuvem desde 23/12/2026, logo depois da do #39. A Entrega 3 entra na `main` pelo PR #40 em 23/12/2026, só com os testes automáticos, por decisão do Victor ("aprovo tudo"). Falta o teste no celular, com o preview da `fatia/08-visual-do-perfil` liberado no Turnstile.

**Aceite:** testes de aceitação 7 e 9 da seção 9.5, mais:

- Dada a exclusão de conta, então não sobra nenhuma linha nem arquivo do usuário. Automatizado na Entrega 1, no pgTAP e no teste de fluxo.

**Fora do escopo:** eixo Como (Fase 3), sequência semanal (Fase 2), aba Listas (Fase 2, decisão de 22/12/2026).

**Você vai aprender:** privacidade por desenho; agregação segura; como atender os direitos do titular na prática.

---

### Fatia 9: Seguir e feed

**Status:** em andamento (desde 23/12/2026, em três entregas; as três na `main` em 23/12/2026, falta o teste no celular) · **Tamanho:** M

**Objetivo:** o lado social mínimo. Seguir pessoas e ver as visitas delas, respeitando visibilidade e atraso.

**Você vai ver:** o usuário de teste A segue B e vê no feed só as visitas que B deixou ver, na ordem certa. Perfil privado pede aprovação. Bloquear e denunciar funcionam.

**Ler antes:** [7.13 Seguir e feed](visao/07-regras/13-seguir-e-feed.md) · [7.5 Publicação](visao/07-regras/05-publicacao-visibilidade-e-atraso.md) · [9. Privacidade](visao/09-privacidade-seguranca-e-lgpd.md)

**Decisões do Victor (23/12/2026), com o plano aprovado em três entregas:** o perfil privado só muda o seguir (seguir exige aprovação, e as visitas "seguidores" ficam atrás disso); visita pública continua pública para quem está logado. As listas de quem segue e de seguidores são só da própria pessoa; os números aparecem para todo mundo. Bloquear é em mão dupla: os dois deixam de se ver. O "Em alta" é da cidade de residência de quem vê.

**Tarefas:**

**Entrega 1, seguir e perfil privado:**

- [x] Políticas de `follows` para seguir, deixar de seguir, aceitar e recusar. Quem segue é sempre a sessão; o status é decidido por um gatilho: perfil público aceita na hora, perfil privado vira pedido. Ao abrir o perfil de novo, os pedidos que esperavam são aceitos.
- [x] Coluna `profiles.is_private`, mudada só pela dona, com o interruptor "Perfil privado" nas Configurações. Os @ `seguindo` e `seguidores` ficam reservados.
- [x] Botão "Seguir / Pedir para seguir / Deixar de seguir / Cancelar pedido" no perfil de outra pessoa; números de seguir nos dois perfis (função `follow_counts`); listas `/perfil/seguindo` e `/perfil/seguidores`, com os pedidos para responder; "Encontrar pessoas" no Feed, pelo nome ou pelo @.
- [x] Teste de aceitação 3 no banco e no fluxo: B não segue A e não vê; C segue e vê; o pedido pendente não libera nada.
- [x] Aplicar a migração na nuvem, com o SQL aprovado pelo Victor. A migração `20261223125240_follow_users` está na nuvem desde 23/12/2026, aplicada por ele com `npx supabase db push --remote`. A Entrega 1 entrou na `main` em 23/12/2026 (PR #41), só com os testes automáticos. O teste no celular fica para o preview desta branch, quando entrar no Turnstile.

**Entrega 2, feed e "Em alta":**

- [x] Feed cronológico (view `feed_visits` com `security_invoker`), por páginas de `feed_page_size` (20) com "Carregar mais", só com visitas de quem você segue; as próprias ficam no Diário. A view herda o RLS de `visits` (ADR 0019): testes 1 e 3 aplicados ao feed no banco e no fluxo.
- [x] Visual do feed escolhido na Fatia 4.1: lista do mais recente, com a foto grande quando houver e as ocasiões. O "Em alta" fica numa fileira depois da segunda visita no celular e numa coluna à direita no computador, com "Seus últimos lugares" embaixo. "Encontrar pessoas" virou uma gaveta no topo, aberta quando o feed está vazio ou há busca. [Detalhes](design/identidade.md#feed-fatia-9).
- [x] "Em alta na cidade" (decisão de 04/12/2026, Fatia 4.1): os lugares da cidade de residência com mais pessoas diferentes nas últimas 4 semanas, pela função `trending_places`, com os parâmetros `trending_window_days` (28), `trending_min_people` (2) e `trending_max_places` (8). Conta só visitas públicas e já publicadas; a foto é a de uma visita pública. As visitas de quem você segue continuam em ordem de data.
- [x] Aplicar a migração na nuvem, com o SQL aprovado pelo Victor. A migração `20261223140006_feed_and_trending` está na nuvem desde 23/12/2026, aplicada por ele. A Entrega 2 entrou na `main` em 23/12/2026 (PR #42), só com os testes automáticos. O teste no celular fica para o preview da branch, quando entrar no Turnstile.

**Entrega 3, bloquear e denunciar:**

- [x] Tabela `blocks`: quem bloqueia some para quem foi bloqueado em tudo (perfil, visitas, fotos, favoritos, selo), e as relações de seguir entre os dois são desfeitas. O bloqueio vale nos dois sentidos, pela função `private.is_blocked_between`, que entrou na política de `profiles` e nas funções `visit_visible_to_viewer`, `profile_summary`, `profile_map`, `first_to_register_visits` e `follow_counts`.
- [x] Tabela `content_reports`: denúncia de perfil, visita ou foto, com motivo fixo e sem texto livre; só quem denunciou vê; o Victor revisa no Studio, só com leitura. Um gatilho recusa denunciar o que a pessoa não vê e o que é dela; a mesma coisa só é denunciada uma vez por pessoa.
- [x] Menu "⋯" com "Bloquear" e "Denunciar" no perfil de outra pessoa e em cada visita do feed (visita e foto); "Pessoas bloqueadas" nas Configurações, com "Desbloquear"; "Exportar meus dados" com quem você segue, bloqueios e denúncias.
- [x] Aplicar a migração na nuvem, com o SQL aprovado pelo Victor, e testar no celular. A migração `20261223170000_blocks_and_reports` está na nuvem desde 23/12/2026. A Entrega 3 entra na `main` pelo PR #43 em 23/12/2026, só com os testes automáticos, por decisão do Victor. Falta o teste das três entregas no celular, com o preview da `fatia/09-seguir-e-feed` liberado no Turnstile.

**Aceite:** testes de aceitação 1 e 3 da seção 9.5 aplicados ao feed, mais:

- Dado que A bloqueou B, então B não vê A em lugar nenhum.

**Fora do escopo:** curtidas, comentários, notificações (Fase 2).

**Você vai aprender:** modelagem de grafo social simples; paginação; views seguras.

---

### Fatia 10: Atualização da base e preparação do beta

**Status:** em andamento (desde 23/12/2026, em cinco entregas) · **Tamanho:** G

**Objetivo:** deixar o app pronto para as primeiras pessoas de verdade.

**Você vai ver:** o Lugora num endereço público, instalado no seu celular, com os dados da Fase 0 importados (com autorização) e a página Sobre com a atribuição dos dados.

**Ler antes:** [10. Arquitetura (atualização incremental e atribuição)](visao/10-arquitetura-e-stack.md) · [12. Métricas](visao/12-metricas-do-produto.md) · [11. Fase 0](visao/11-fase-0-plano-do-teste-concierge.md) · [9.1 LGPD](visao/09-privacidade-seguranca-e-lgpd.md)

**Decisões do Victor (23/12/2026), com o plano aprovado em cinco entregas:** (1) métricas e páginas públicas; (2) atualização incremental do Overture; (3) login e e-mail (SMTP com domínio próprio, limites do login, login com Google); (4) produção e aceite; (5) importar a Fase 0. A Fase 0 ainda não aconteceu: a fatia fecha com o importador pronto e testado com dados fictícios, e a importação real vira item do portão do beta. O domínio é compra do Victor; o contato dos termos é um e-mail do projeto, no domínio. O plano grátis do Supabase permite dois projetos: o "Oceanthief's Project" sai para dar lugar ao de produção. O login com Google fica.

**Tarefas:**

- [x] Atualização mensal incremental pelo changelog do Overture: idempotente, registrada em `overture_imports`, com `removed` virando sinalização (D2). `pipelines/overture/atualizar_lugares.py` (ADR 0021): lê só as mudanças de Juiz de Fora, reencontra pelo nome quem trocou de GERS, dá GERS a lugares criados por pessoas (D6), mescla iguais (D4) e grava avisos "fechou de vez" do pipeline (`place_flags.source = 'import'`), que contam junto com os das pessoas; `--completo` compara o snapshot inteiro para pular releases. Entrega 2, PR #45.
- [ ] Projeto Supabase de produção, migrações aplicadas pela CLI, e a Vercel apontando para ele.
- [ ] Login com Google, como opção além do código por e-mail (decidido na Fatia 2).
- [ ] Provedor de e-mail próprio (SMTP) para o código de acesso: o do Supabase é só para testes (ADR 0009).
- [x] Termos de uso e política de privacidade em linguagem simples (revisar com um advogado antes de abrir ao público). `/termos` novo e `/privacidade` revisada (fotos, seguir, bloqueios, denúncias, eventos), ligadas entre si, no cadastro e no rodapé do perfil; versão `2026-12-rascunho` nos aceites. O contato para dúvidas espera o domínio (Entrega 3).
- [x] Página Sobre com a atribuição (seção 10): `/sobre`, com os créditos do OpenStreetMap, do Overture e das fontes dos lugares; os textos das licenças e o aviso da Foursquare em `LICENSES/`.
- [x] Tabela `events` gravando os eventos da seção 12, por gatilhos no banco e pela função `track_event` para os eventos de tela (ADR 0020); sem leitura pela API; ligados à pessoa só com o consentimento de análises; na exportação; agregado semanal em `private.weekly_metrics`. `map_viewed` já é gravado pelo app; `map_shared`, `gallery_viewed` e os convites esperam as funções. A migração `20261223210000_events_and_legal` está na nuvem desde 23/12/2026; a Entrega 1 entra na `main` pelo PR #44 em 23/12/2026, só com os testes automáticos, por decisão do Victor.
- [ ] Importar os registros da Fase 0 e medir quantos lugares digitados pelas pessoas a base encontrou (cobertura real).

**Aceite:** todos os 9 testes de aceitação da seção 9.5 passando contra o projeto de homologação, e o checklist do portão do beta abaixo.

**Você vai aprender:** deploy; separação de ambientes (local, homologação, produção); captura de mudanças (CDC); métricas de produto.

---

## Portão do beta

O beta fechado (20 a 30 pessoas) só abre quando:

- [ ] A Fase 0 terminou e foi analisada contra os critérios da seção 11.6.
- [ ] As decisões da Fase 0 foram aplicadas: lista de ocasiões revisada e ideias de `ideias-para-depois.md` promovidas ou arquivadas.
- [ ] As Fatias 0 a 10 estão concluídas, incluindo as curtas 4.1, 4.2 e 4.3.
- [ ] Os 9 testes de aceitação da seção 9.5 passam em homologação.
- [ ] Cada consentimento opcional, incluindo o de localização, pode ser retirado pelo app (seção 9.1).
- [ ] Os termos, a política de privacidade e a atribuição estão publicados.
- [ ] Os eventos de métricas estão sendo gravados.
- [ ] O e-mail de login sai por um SMTP com domínio próprio: o serviço padrão do Supabase só entrega para a equipe do projeto, 2 por hora, e o Resend sem domínio só entrega para o e-mail da conta (ADR 0012).
- [ ] O limite do login não é dividido por todo mundo: Auth chamado pelo navegador ou limites ajustados no painel (ADR 0012).
- [ ] O risco de anotar a hora em que cada visita aparece foi revisto (ADR 0011).

## Fases 2 e 3 (detalhar só depois do portão)

**Fase 2, convites e hábito** (seção 6 do documento):

- listas públicas e de curadoria;
- viagem em grupo;
- mapa em hexágonos H3 e imagem para story;
- galeria do lugar (7.7);
- convites rastreados (medir o K);
- sequência semanal (7.9);
- resumo semanal por e-mail;
- camada analítica com dbt e dashboard;
- modo demonstração para recrutadores.

**Fase 3, descoberta por cidade:**

- busca por ocasião;
- índice morador × visitante (7.11);
- nota de quem você segue;
- eixo Como do perfil;
- retrospectiva anual.

---

## Trilha A: Fase 0 (em paralelo, quase sem código)

Plano completo em [11. Fase 0](visao/11-fase-0-plano-do-teste-concierge.md).

- [ ] Definir a data de início.
- [ ] Recrutar 26 pessoas nos 5 grupos (11.2), com pessoas que se conhecem dentro de cada grupo.
- [ ] Formulários de cadastro e de registro, mais a autorização de uso dos dados (11.3).
- [ ] Script Python do mapa semanal (folium), em `pipelines/fase0/`, com os dados fora do git.
- [ ] Entrevistas iniciais (roteiro 11.5).
- [ ] 4 semanas de ritual semanal, sem cobrança individual (11.4).
- [ ] Entrevistas finais e análise contra os critérios de sucesso (11.6).
- [ ] Teste de cobertura real: quantos lugares registrados pelas pessoas existem na base.

## Tarefas paralelas de portfólio

- [ ] Publicar o diagnóstico do Overture: `pipelines/overture/README.md` mais um post contando os achados.
- [ ] Reservar o nome: INPI (classes 9 e 42), domínio e @ nas redes.
- [ ] Revisar o `CLAUDE.md` a cada 3 fatias e cortar o que não faz diferença.

# Diário do projeto

O que aconteceu em cada sessão, da mais nova para a mais antiga. Uma entrada curta por sessão, com links para PRs e documentos. O retrato de agora fica em [estado-do-projeto.md](estado-do-projeto.md).

## 15/12/2026

- [Auditoria completa](auditorias/2026-12-15.md): segurança, pontas soltas, a ideia e o design para retenção.
- Achado principal de segurança: o login por código não tem captcha. Fica para a Fatia 4.2.
- Ponta solta: o #21 entrou às 13h02 de 04/12, e dois commits enviados depois ficaram fora de qualquer PR. Eles vão no PR #22, junto com a auditoria.
- Nenhum commit entre 04/12 e 15/12. A Fatia 4 (#11) segue fora da `main`, e a Fase 0 não começou.
- O Victor fez o merge do #22 e do #23, e autorizou o Claude a fazer os merges daqui para a frente. O cronômetro do registro passou para a Fatia 4.2, e o captcha do login entrou nela.
- **A Fatia 4 entrou na `main`:** o Claude fez o merge do #11, com o CI todo verde. É o primeiro merge feito pelo Claude.
- Dependabot em dia: o Claude revisou o #2, o #5 e o #12, pediu ao Dependabot para refazê-los em cima da `main` atual e fez os três merges com o CI verde. Não há PR aberto.
- Pendente no PC do Victor: `pip install -U duckdb` no ambiente dos pipelines, para chegar à versão mínima nova (2.0.1).
- **Fatia 4.2 começou** (PR #26, aberto até o fim da fatia). A 4.1 ficou pausada: só falta a parte do Victor.
  - Captcha no login com o Cloudflare Turnstile ([ADR 0013](decisoes/0013-captcha-no-login.md)). Sem a chave do site, nada muda no PC nem no CI. Conferido no PC com a chave de teste da Cloudflare, em 390 px e 1280 px, nos temas claro e escuro.
  - [Guia da nuvem](guia-da-nuvem.md) com os 9 passos da homologação e quem faz cada um. A ordem importa: o captcha só é ligado no Supabase depois que o widget aparece no preview.
  - O projeto `lugora-homologacao` segue pausado. Próximo passo: o Victor reativá-lo no painel.

## 04/12/2026

- Criada a primeira leva de agentes (PR #18): `implementador-banco`, `implementador-web`, `implementador-pipelines` e `revisor-de-pr`. O catálogo, com os planejados, está em [agentes.md](agentes.md).
- Criada a memória do projeto no repositório: este diário, o [estado do projeto](estado-do-projeto.md) e a [auditoria de 03/12](auditorias/2026-12-03.md).
- `gh pr merge` passa a pedir confirmação no `.claude/settings.json`.
- O Victor liberou disco e memória (limpou o cache do Spotify e fechou programas), e o banco local voltou a subir.
- **Fatia 4 fechada** no PR #11:
  - migração da busca aplicada;
  - 334 testes de banco, 302 de lógica e 6 de fluxo;
  - prints tirados.
- **Revisão de privacidade da Fatia 4.** Achou que `publish_on`, visível pela API, revelava a cidade onde a pessoa mora e as viagens dela.
  - A migração `hide_publish_date` foi escrita, testada (345 testes) e aprovada pelo Victor. A hora do fim da viagem fica como está, por decisão dele.
  - Entrou também um teste de update direto na viagem de outra pessoa.
- Conferidos com a Fatia 4: o mapa com o MapLibre novo (#16) e as telas de erro e os cabeçalhos (#17).
- Criadas no roadmap as fatias curtas 4.1 (protótipos visuais), 4.2 (nuvem) e 4.3 ("Quero ir"). O ADR 0012 registra o e-mail pelo Resend.
- O merge pelo Claude foi bloqueado pelo Claude Code. O Victor fez os merges do #18 e do #15 na `main` e o do #16 na Fatia 4. A branch da Fatia 4 recebeu a `main` atualizada.
- **Fatia 4.1 começou** (PR #21, rascunho): a página `/prototipos` traz mapa, perfil e feed, com duas versões de cada, nos temas claro e escuro, no celular e no computador, e o carregamento no formato do conteúdo.
  - Fotos: decidido que são do Victor, de lugares de JF, reduzidas e sem metadados. O script `npm run fotos:prototipos` faz isso e foi testado com uma foto falsa com GPS.
  - A pasta das fotos ainda está vazia; os protótipos mostram o ícone da categoria no lugar da foto.
  - Três pontos dos protótipos não estão na visão: capa, bio e favoritos no perfil; "em alta" no feed; barra de navegação no computador. O Victor aprovou os três, que viraram tarefas nas Fatias 8 e 9.
  - A pedido do Victor, a lista da demonstração passou de 100 para 102 lugares: entraram a Praça Cívica da UFJF (praça) e a Via São Pedro (espaço esportivo, o trecho da Av. Pedro Henrique Krambeck usado para correr). As visitas fictícias foram sorteadas de novo. Agora o Victor sempre tem visitas no Mariano Procópio e nesses dois lugares, para as fotos dele aparecerem no perfil e no mapa.
- O app na porta 3000 do PC agora roda o build da Fatia 4.1, que é a Fatia 4 mais a página `/prototipos`.

## 03/12/2026

- Volta ao projeto depois de três semanas com a Fatia 4 parada.
- [Auditoria completa](auditorias/2026-12-03.md), com pesquisa de apps parecidos.
- Entrevista sobre agentes. As decisões estão no [estado do projeto](estado-do-projeto.md).
- Aprovada a migração que ordena a busca também pelas visitas públicas (commit na Fatia 4, PR #11).
- PRs dos problemas urgentes:
  - #16: Next 16.4.6, que corrige falhas de segurança;
  - #15: Dependabot sem saltos de versão grandes;
  - #17: cabeçalhos de segurança e telas de erro.
- Descoberto que a Vercel já estava ligada ao GitHub, com o preview protegido por login.

## Antes deste diário

A história está no `git log`, nos PRs #1 a #11 e no [roadmap](roadmap.md).

- Fatias 0 a 3 concluídas.
- Na Fatia 4, as migrações chegaram ao Supabase na nuvem. O envio da configuração foi recusado, porque o plano grátis não aceita os modelos de e-mail sem um serviço de e-mail próprio.

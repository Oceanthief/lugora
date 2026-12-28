# Decisões técnicas (ADRs)

Um ADR (*Architecture Decision Record*) é um arquivo curto que registra uma decisão: o contexto, as opções, o que foi escolhido e as consequências. Serve para não rediscutir o que já foi decidido e para mostrar o raciocínio a quem lê o projeto.

Para criar um novo, use a skill `/adr <título>` no Claude Code, ou copie `0000-modelo.md`.

| # | Decisão | Status |
| --- | --- | --- |
| [0001](0001-stack.md) | Stack: PWA em Next.js, Supabase e MapLibre | aceita |
| [0002](0002-estrutura-do-repositorio.md) | Estrutura do repositório | aceita |
| [0003](0003-idioma-do-codigo.md) | Código em inglês, interface em português | aceita |
| [0004](0004-base-de-lugares-overture.md) | Base de lugares: Overture Maps | aceita |
| [0005](0005-privacidade-nos-agregados.md) | Privacidade nos números e mapas públicos | aceita |
| [0006](0006-mapa-no-app.md) | Mapa: como o MapLibre entra no app | proposta |
| [0007](0007-tokens-de-design.md) | Tokens de design: fonte única em TypeScript | proposta |
| [0008](0008-paises-e-cidades-overture-ibge.md) | Países e cidades: polígonos do Overture, lista oficial do IBGE | aceita |
| [0009](0009-login-por-codigo.md) | Login por código de 6 dígitos enviado por e-mail | aceita |
| [0010](0010-busca-de-lugares-e-revisao.md) | Busca de lugares e revisão manual da deduplicação | aceita |
| [0011](0011-publicacao-viagens-e-colunas-escondidas.md) | Publicação das visitas, viagens e colunas escondidas da API | aceita |
| [0012](0012-protecao-da-api-antes-da-nuvem.md) | Proteção da API antes da nuvem | aceita |
| [0013](0013-captcha-no-login.md) | Captcha no login por código (Cloudflare Turnstile) | aceita |
| [0014](0014-criacao-de-lugares.md) | Criação e fechamento de lugares pelo app | aceita |
| [0015](0015-cidades-do-mundo.md) | Cidades do mundo para o "Já estive" | aceita |
| [0016](0016-mapa-de-paises.md) | Mapa de países: contornos num arquivo do app | aceita |
| [0017](0017-envio-de-fotos.md) | Envio de fotos: o navegador reduz, o servidor limpa | aceita |
| [0018](0018-exportar-e-excluir-a-conta.md) | Exportar os dados e excluir a conta | proposta |
| [0019](0019-regra-de-visibilidade-compartilhada.md) | Perfil público: a regra de visibilidade num lugar só | proposta |
| [0020](0020-eventos-de-produto.md) | Eventos de produto gravados pelo banco | proposta |
| [0021](0021-atualizacao-incremental-do-overture.md) | Atualização incremental do Overture pelo changelog | proposta |

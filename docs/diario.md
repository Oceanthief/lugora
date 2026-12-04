# Diário do projeto

O que aconteceu em cada sessão, da mais nova para a mais antiga. Uma entrada curta por sessão, com links para PRs e documentos. O retrato de agora fica em [estado-do-projeto.md](estado-do-projeto.md).

## 04/12/2026

- Criada a primeira leva de agentes (PR #18): `implementador-banco`, `implementador-web`, `implementador-pipelines` e `revisor-de-pr`. O catálogo, com os planejados, está em [agentes.md](agentes.md).
- Criada a memória do projeto no repositório: este diário, o [estado do projeto](estado-do-projeto.md) e a [auditoria de 03/12](auditorias/2026-12-03.md).
- `gh pr merge` passa a pedir confirmação no `.claude/settings.json`.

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

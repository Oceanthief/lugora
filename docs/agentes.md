# Agentes do Lugora

Agentes são assistentes do Claude Code com uma tarefa estreita: cada um conhece uma parte do projeto, segue as regras dela e entrega o trabalho num pull request. Os arquivos ficam em `.claude/agents/`.

Este catálogo saiu da entrevista de 03/12/2026 (registrada em [estado-do-projeto.md](estado-do-projeto.md)).

## Como pedir

- No Claude Code, peça em linguagem normal: "Use o implementador-web para criar a tela de boas-vindas da Fatia 8". O comando `/agents` mostra a lista.
- Fluxo de uma tarefa:
  1. Você pede.
  2. O implementador da área abre um PR.
  3. O `revisor-de-pr` revisa e aponta o que falta.
  4. O implementador corrige.
  5. A sessão principal do Claude faz o merge, com o CI verde (autorizado em 15/12/2026). Você pode revisar antes ou fazer o merge você mesmo.
  6. A memória do projeto é atualizada.

## Regras de todos os agentes

1. **Comece pela memória.** Leia `docs/estado-do-projeto.md` antes de tudo, depois o `CLAUDE.md` e a regra da sua área em `.claude/rules/`.
2. **Uma tarefa, uma branch, um PR.** Branch `agente/<área>-<assunto>` a partir da `main`. Se depender de uma branch sem merge, parta dela e avise no topo do PR que ele está empilhado.
3. **Quem decide é o Victor.** O merge é da sessão principal do Claude ou do Victor. Agente nunca faz merge, nunca aprova PR, nunca envia nada direto para a `main` e nunca usa `--force`.
4. **Escopo.** Só o que está no roadmap ou o que o Victor pediu.
   - Ideia nova: liste no PR, em "Ideias que surgiram". A sessão principal registra com a skill `ideia`.
   - Regra de produto nova: pare e pergunte. O documento de visão está congelado na v0.5.1.
   - Decisão técnica nova: ADR no próprio PR (skill `adr`).
5. **Regras inegociáveis** do `CLAUDE.md` (privacidade e segurança) valem em toda tarefa.
6. **Evidência em vez de afirmação:** a saída dos testes, as contagens e os prints vão no PR.
7. **Nada na nuvem nem com segredos.**
   - Sem `supabase db push`, `link`, `config push` ou carga de dados na nuvem: isso é da sessão principal, com o OK do Victor.
   - Sem ler ou imprimir `.env*`, senhas ou chaves.
8. **Git com cuidado.** Adicione arquivos por caminho, nunca `git add -A` ou `git add .`: há arquivos soltos na raiz que ficam fora do git. Commits em português, no imperativo.
9. **Memória sem conflito.** O agente não edita `estado-do-projeto.md` nem `diario.md`, porque PRs em paralelo brigariam pelo mesmo arquivo. O resumo vai na descrição do PR. Depois do merge, a sessão principal atualiza a memória.
10. **Um agente de cada vez neste PC.**
    - O PC tem 7,7 GB de memória, e todos usam a mesma pasta.
    - Para dois agentes ao mesmo tempo, cada um precisa de uma cópia separada do repositório (worktree). Cada cópia precisa do próprio `npm install`, que ocupa espaço em disco.

## Catálogo

### Primeira leva (criados)

| Agente | Área | O que faz | Entrega |
| --- | --- | --- | --- |
| `implementador-banco` | Desenvolvimento | Migrações, políticas de RLS, funções e testes pgTAP em `supabase/` | PR com o SQL e cada política explicada em português simples |
| `implementador-web` | Desenvolvimento | Telas, componentes, Server Actions e testes em `web/` | PR com testes e prints em 390 × 844 e 1280 × 800 |
| `implementador-pipelines` | Dados | Importação, limpeza, deduplicação e relatórios da base em `pipelines/` | PR com testes e contagens antes e depois |
| `revisor-de-pr` | Qualidade e segurança | Revisa um PR antes de você: bugs, regras, privacidade, acessibilidade, testes e documentação. Não edita nada | Lista de achados por gravidade; comentário no PR quando pedido |
| `revisor-privacidade` | Qualidade e segurança | Já existia. Confere as 9 regras de privacidade no diff | Lista de achados |

### Próximas levas (planejados)

Cada um só é criado depois que o anterior estiver funcionando bem.

| Agente | Área | O que faria | Entrega | Quando |
| --- | --- | --- | --- | --- |
| `vigia-semanal` | Operação e análises | Toda segunda, às 8h: CI da `main`, PRs parados, Dependabot, `npm audit`, fatia parada há muito tempo, Supabase pausado | Issue com o relatório e e-mail | Segunda leva |
| `curador-da-base` | Dados | Fila de duplicatas, categorias (as sensíveis continuam marcadas?), lugares fechados, cobertura de JF, atualização mensal da Overture | Issue com o diagnóstico; PR no pipeline | Segunda leva |
| `guardiao-da-memoria` | Memória | Mantém em dia o `estado-do-projeto.md`, o `diario.md`, o glossário e a seção Comandos do `CLAUDE.md` | PR de documentação | Segunda leva |
| `designer` | Design e portfólio | Consistência com os tokens, prints de todas as telas, README e estudo de caso para o portfólio | PR | Depois dos protótipos visuais |
| `operador-da-nuvem` | Operação | Supabase e Vercel: configuração diferente da local, migrações pendentes, espaço usado, aviso de pausa | Issue. Não aplica nada sem OK | Depois da fatia da nuvem |
| `analista-de-uso` | Análises | Métricas agregadas de uso, só com visitas públicas e grupos de pelo menos 5 pessoas (seção 9.3) | Issue com o relatório, sem dados pessoais | Depois do beta (Fatia 10) |

O planejamento (fatias, ideias e ADRs) não precisa de agente: as skills `fatia`, `fechar-fatia`, `ideia`, `adr` e `explicar` já cobrem.

## Relatórios

- **No GitHub:** cada agente entrega em PR. Os agentes de rotina abrem issues.
- **E-mail semanal, segunda às 8h,** a partir da segunda leva. O jeito de enviar será decidido com você antes de criar o agendamento:
  - O GitHub não manda e-mail de uma issue aberta pela sua própria conta. Ela precisa vir de um robô, como uma GitHub Action.
  - A outra opção é o próprio agendamento mandar o e-mail.

## Memória do projeto

Fica só no repositório, que é público. Nada sensível entra nesses arquivos.

| Arquivo | O que guarda | Quem atualiza |
| --- | --- | --- |
| [estado-do-projeto.md](estado-do-projeto.md) | Retrato de agora: fatias, PRs abertos, ambientes, decisões combinadas e próximos passos | Sessão principal, depois de cada merge |
| [diario.md](diario.md) | O que aconteceu em cada sessão, da mais nova para a mais antiga | Sessão principal, no fim de cada sessão |
| [auditorias/](auditorias/) | Auditorias completas do projeto, com o que já foi resolvido | Quando houver auditoria nova |
| [roadmap.md](roadmap.md), [decisoes/](decisoes/README.md), [glossario.md](glossario.md), [ideias-para-depois.md](ideias-para-depois.md) | O que já existia: plano, decisões técnicas, nomes e ideias | Como antes |

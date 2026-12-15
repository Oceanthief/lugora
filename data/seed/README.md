# Dados de seed

| Arquivo | O que é |
| --- | --- |
| `lugares_jf_seed.csv` | 102 lugares reais de Juiz de Fora (Overture Maps), com nomes corrigidos à mão. As linhas 1 a 100 foram exportadas em UTF-8, sem nenhuma mudança de valor, da aba "Lugares" da planilha `lugares_jf_nomes_corrigidos.xlsx`. As linhas 101 e 102 (Praça Cívica da UFJF e Via São Pedro) foram acrescentadas à mão em 04/12/2026, a pedido do Victor, com os dados do Overture da base local; elas não estão na planilha. |
| `mock-data_ficticio_backup.ts` | Cópia de `web/src/lib/mock-data.ts` antes da troca: lugares, visitas, feed e "Quero ir" fictícios. Só para consulta; não é usado pelo app. Só o nome do usuário logado foi trocado pelo do Victor Ramos, como no app; o resto está como era. |

Os usuários e as visitas de demonstração não vêm daqui: são gerados por `npm run seed:demo` (em `web/`), com semente fixa, em `web/src/data/demo.json`.

## Como os lugares chegam ao app

Em `web/`, `npm run seed:lugares` lê o CSV e grava `web/src/data/places.json`, que é o que o app usa enquanto não existe banco.

- A chave de cada lugar é o `id_overture` (ou nome + lat + lng, se faltar). Rodar de novo atualiza, não duplica.
- As coordenadas vêm das colunas `lat` e `lng`. Não há geocodificação por endereço ou CEP.
- `categoria_app` vira a categoria do app pela tabela `SEED_CATEGORIES` do script (veja o glossário).
- `confianca`, `fontes`, `categoria_detalhe` e `seed_id` ficam só no CSV: são metadados de curadoria.

Os dados do Overture exigem atribuição no app (seção 10 do documento), que entra na página Sobre (Fatia 10).

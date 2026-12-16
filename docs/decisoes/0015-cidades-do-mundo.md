# 0015. Cidades do mundo para o "Já estive"

- **Status:** aceita (Fatia 6)
- **Data:** 2026-12-16

## Contexto

No "Já estive" (seção 7.4, camada 1), a pessoa marca as cidades onde esteve, no Brasil e fora. O banco só tinha os 5.571 municípios do Brasil. Faltava escolher a fonte das cidades do exterior e quantas importar: o plano grátis do Supabase tem 500 MB, e 317 MB já estavam em uso.

## Opções consideradas

As fontes foram comparadas com 103 destinos, dos grandes (Paris) aos pequenos (Hallstatt, El Chaltén).

| Fonte e corte | Cidades | Destinos que faltam |
| --- | --- | --- |
| Natural Earth | 7.342 | 37 |
| GeoNames, mais de 15 mil habitantes | 31.915 | 32 |
| GeoNames, mais de 5 mil habitantes | 65.821 | 15 |
| Overture, mais de 15 mil habitantes | 29.589 | 36 |
| Overture, destaque a partir de 35 | 99.428 | 12 |
| **Overture, regra escolhida (antes da lista de ajustes)** | **90.377** | **9** |
| Overture, toda cidade e vila, ou destaque a partir de 35 | 162.988 | 8 |

O corte por população é o mais comum, mas perde os destinos turísticos pequenos.

## Decisão

**Fonte: Overture, tema divisions.** É o que a seção 7.3 já pedia, com um pipeline só. A licença (ODbL) é a mesma dos limites do Brasil.

**Corte,** em `pipelines/overture/importar_cidades_mundo.py`. Entra a cidade que cumpre uma destas condições:

- destaque (`prominence`, de 0 a 100) a partir de 40;
- destaque a partir de 35 e página na Wikidata;
- classe cidade ou vila, com página na Wikidata e nome em 8 idiomas ou mais.

**Lista de ajustes** (`cidades_ajustes.csv`, 122 cidades): a grafia do Brasil, porque o Overture usa a de Portugal ("Amesterdão") e tem erros ("Masculinos" para Malé); o nome da ilha, para quem procura "Aruba"; e os destinos que o corte deixaria de fora, como Oia, Hallstatt e o Vaticano.

**Só o ponto, sem o contorno.** As 87.968 cidades ocupam cerca de 35 MB. Os contornos do Brasil sozinhos ocupam 188 MB. As cidades do Brasil passam a usar o ponto da sede, e não mais o meio do município.

**Territórios** (Porto Rico, Hong Kong, Aruba) entram em `countries` com `is_territory`, sem contorno. Como aparecem no mapa e se contam como país fica para a Entrega 3 da Fatia 6.

**Nomes dos países:** o app usa o `Intl.DisplayNames`, em pt-BR, pelo código do país. Isso roda no servidor, porque cada navegador pode ter uma versão diferente da lista. Os nomes do Overture misturam as grafias de Portugal e do Brasil. As áreas com código `X?`, que só existem na base (Cisjordânia, Colinas de Golã), têm o nome em `web/src/content/pt-BR.ts`, porque no banco parte delas está em árabe ou hebraico.

**O cadastro não muda:** a cidade de residência continua só entre as do Brasil.

## Consequências

- O banco da nuvem deve ir de 317 para cerca de 355 MB, de 500 MB.
- A busca lê a tabela inteira e leva de 17 a 58 ms no PC, sem índice de texto, que ocuparia mais espaço.
- Uma cidade que falta entra por uma linha na lista de ajustes e uma nova carga.
- Duas cidades de mesmo nome na mesma região, a mais de 50 km uma da outra, aparecem iguais na busca (305 nomes, um terço deles na China). A menos de 50 km, fica só a mais conhecida.
- O `npx supabase db reset` apaga a carga. O script a refaz com a cópia local, sem baixar de novo.

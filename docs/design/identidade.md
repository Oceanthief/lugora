# Identidade visual do Lugora

**Direção escolhida:** C. Luz de poste (Fatia 1, novembro de 2026). A página de comparação `/estilos`, com as outras direções avaliadas (A, B e a mistura D), saiu do app e fica no histórico do git (`web/src/app/estilos/`).

**A ideia:** a cidade depois das seis. Fundo azul-noite no tema escuro, a luz âmbar dos postes em tudo o que você já viveu e controles em pílula que flutuam sobre o mapa.

**Tom pedido:** urbano, leve, sem muita informação disputando a atenção.

## Princípios

1. **O âmbar é a luz, não enfeite.** Ele aparece só na ação principal (botão, Registrar, aba ativa) e no que você já viveu (nota, ocasião escolhida, faixas do mapa).
2. **Uma coisa acesa por tela.** O brilho (`shadow-glow`) vai no que está "aceso", como o lugar visitado ou o botão central. O resto fica calmo.
3. **Pouca informação por vez.** Um cartão de visita mostra nome, categoria e cidade, nota, data e ocasião. Cada informação fica na sua linha ou na sua pílula, sem separadores como "·".
4. **Cantos generosos.** Os cartões têm cantos de 24 px; botões, ocasiões, abas e a barra inferior são pílulas.
5. **Nenhuma cor solta.** Só os tokens abaixo, pelas classes do Tailwind (`bg-canvas`, `text-ink`...). Um teste confere o contraste de todos eles.

## Onde estão os tokens

- **Fonte única:** [`web/src/lib/design-tokens.ts`](../../web/src/lib/design-tokens.ts). Para mudar uma cor, mude só ali.
- **CSS:** o layout injeta as variáveis `--lugora-*` (tema claro, tema escuro e `data-theme`).
- **Classes:** `web/src/app/globals.css` transforma as variáveis em classes do Tailwind.
- **Testes:** `npm test` confere o contraste (`design-tokens.test.ts`) e as faixas do mapa com daltonismo (`color-vision.ts`).
- **Tema:** segue o aparelho. Para forçar um tema num trecho da página, use `data-theme="light"` ou `data-theme="dark"`.

## Cores

| Token | Classe | Claro | Escuro | Uso |
| --- | --- | --- | --- | --- |
| `canvas` | `bg-canvas` | `#F4F5F8` (neblina) | `#131A25` (asfalto) | Fundo da tela |
| `surface` | `bg-surface` | `#FFFFFF` (calçada) | `#1C2635` (calçada à noite) | Cartões, barra inferior, campos |
| `ink` | `text-ink` | `#19212E` | `#F3EEE6` (branco quente) | Texto principal e ícones |
| `ink-muted` | `text-ink-muted` | `#4E5767` | `#AEB6C4` | Texto secundário: categoria, data, legenda |
| `accent` | `bg-accent`, `text-accent` | `#AC530A` (âmbar queimado) | `#F2A93B` (âmbar) | Ação principal, aba ativa, nota |
| `on-accent` | `text-on-accent` | `#FFFFFF` | `#1A1206` | Texto e ícone sobre o âmbar |
| `glow` | `bg-glow` | `#FBE7C8` | `#3A2E1C` | Ocasião escolhida, fundo do ícone aceso |
| `on-glow` | `text-on-glow` | `#19212E` | `#F6D9A8` | Texto sobre o `glow` |
| `line` | `border-line` | `#DCE0E7` | `#2B3647` | Contornos e divisórias |
| `danger` | `text-danger` | `#B42318` | `#FF8A7A` | Mensagens de erro do formulário |

### Contraste

Meta: 4,5:1 para texto (seção 13). Todos os pares passam e são testados.

| Par | Claro | Escuro |
| --- | --- | --- |
| Texto principal no fundo | 14,8:1 | 15,1:1 |
| Texto principal no cartão | 16,2:1 | 13,2:1 |
| Texto secundário no fundo | 6,7:1 | 8,6:1 |
| Texto secundário no cartão | 7,3:1 | 7,5:1 |
| Texto no botão principal | 5,3:1 | 9,3:1 |
| Texto na ocasião escolhida | 13,4:1 | 9,7:1 |
| Âmbar como texto no fundo | 4,8:1 | 8,7:1 |
| Âmbar como texto no cartão | 5,3:1 | 7,6:1 |
| Erro no fundo | 6,0:1 | 7,6:1 |
| Erro no cartão | 6,6:1 | 6,7:1 |

## Mapa

### Faixas de lugares distintos (seção 7.4)

| Token | Classe | Lugares na cidade | Lugares no país | Claro | Escuro |
| --- | --- | --- | --- | --- | --- |
| `level-1` | `bg-level-1` | 1 | 1 | `#F8E1B5` | `#4A3518` |
| `level-2` | `bg-level-2` | 2 a 5 | 2 a 10 | `#E8A647` | `#8A5A1C` |
| `level-3` | `bg-level-3` | 6 a 15 | 11 a 30 | `#C8771E` | `#D08A2C` |
| `level-4` | `bg-level-4` | 16 ou mais | 31 ou mais | `#7A4310` | `#F7C46A` |

As faixas são parâmetros do banco: `map_city_levels` e `map_country_levels`.

- **Uma cor só, o âmbar, mudando de luminosidade.** No claro, mais lugares deixam a faixa mais escura; no escuro, mais clara. A faixa sempre "acende" contra o fundo.
- **Na legenda,** cada círculo tem contorno `ink`, como no mapa, porque a faixa 1 quase some no fundo.
- **No mapa (desde a Fatia 6),** os círculos das cidades e a legenda seguem o tema, como o mapa base. O círculo tem contorno `ink`. O número de lugares dentro dele usa `ink` ou `canvas`, o que contrastar mais com a faixa (`levelTextTokens`), sempre com 4,5:1 ou mais (testado). Claro: 12,7, 7,7, 4,7 e 7,3:1. Escuro: 10,0, 5,1, 6,1 e 10,9:1.
- **Já estive (Fatia 6):** a cidade só marcada, sem lugar registrado, é um ponto menor, sem número, no token `marked` (`#FFF8EA` no claro, `#2B2417` no escuro), mais apagado que a faixa 1, com o mesmo contorno `ink`. Como ela e a faixa 1 são parecidas, o tamanho e a falta do número fazem a diferença, e não só a cor. O ponto continua no mapa em qualquer zoom.
- **Seguras para daltônicos:** cada faixa difere da vizinha em pelo menos 1,5:1, o que o teste garante. Menor diferença simulada, pelas matrizes de Machado e colegas (2009):

| Tema | Visão normal | Protanopia | Deuteranopia | Tritanopia | Acromatopsia |
| --- | --- | --- | --- | --- | --- |
| Claro | 1,6:1 | 1,7:1 | 1,6:1 | 1,6:1 | 1,6:1 |
| Escuro | 1,8:1 | 1,8:1 | 1,7:1 | 1,7:1 | 1,8:1 |

### Pinos no mapa (Fatia 6)

O mapa base acompanha o tema do app: OpenFreeMap `positron` no claro e `fiord` no escuro. Os pinos são HTML por cima do mapa e usam as classes dos tokens, então trocam de tema sozinhos. Não há mais cor fixa no mapa.

| Peça | Como é | Contraste |
| --- | --- | --- |
| Lugar | Pílula `bg-accent text-on-accent` com o ícone da categoria e a nota; contorno `surface` no claro e `ink` no escuro | Nota: 5,3:1 (claro) e 9,3:1 (escuro). Pílula sobre o mapa: 4,7:1 e 4,0:1 |
| Lugar que cobriria outra pílula | Ponto pequeno `bg-accent`, com o mesmo contorno e a mesma área de toque de 44 px | |
| Cidade, de longe | Círculo na cor da faixa, contorno `ink`, com o número de lugares | Veja as faixas, acima |
| Cidade de "Já estive" | Ponto menor `bg-marked`, contorno `ink`, sem número | Contorno: 15,3:1 (claro) e 13,3:1 (escuro) |
| Nomes dos bairros no `fiord` | Cor `ink` do tema, no lugar do azul do estilo | 6,9:1 (antes, 2,4:1) |

Os pares com cores do próprio app são testados em `design-tokens.test.ts`. Para a pílula sobre o mapa, o teste usa o fundo de cada estilo (`mapBackgrounds`).

### Países no mapa (Fatia 6, Entrega 3)

Só na aba Viagens. Cada país das cidades da aba é pintado com as cores das faixas, pelos lugares distintos visitados em viagem nele. O país só com cidades marcadas fica em `marked`. Área em disputa não é pintada (ADR 0016).

- **Por baixo dos nomes:** a cor entra abaixo do primeiro texto do mapa base, então os nomes de países e cidades continuam legíveis.
- **De longe, quase cheia; de perto, some:** 85% de opacidade até o zoom 4, sumindo até o zoom 8. As pílulas dos lugares aparecem no zoom 9.
- **Contorno `ink`** em volta de cada país pintado, porque `marked` e a faixa 1 quase somem no fundo do mapa. Contorno sobre o mapa: 14,5:1 (claro) e 6,8:1 (escuro), testado.
- **Legenda em tabela:** em Viagens, uma linha para as cidades e outra para os países, com as mesmas cores. "Já estive" é a coluna do 0: cidade ou país sem lugar registrado.
- **Lista:** em Viagens, as cidades ficam agrupadas por país, com a cor da faixa dele no título. A área em disputa fica no fim, sem cor, com o aviso "conta como cidade, mas não como país".
- **Atribuição:** ganha "Países: Overture Maps Foundation". No celular, ocupa duas linhas, e os cartões de baixo ficam acima dela.

## Tipografia

**Urbanist**, uma fonte geométrica e leve, em todos os textos (token `--font-sans`, classe `font-sans`). Ela é carregada pelo `next/font`: os arquivos vêm do próprio site, sem pedido ao Google.

| Papel | Classes | Tamanho |
| --- | --- | --- |
| Título da tela | `text-2xl font-semibold` | 24 px |
| Nome do lugar no cartão | `text-lg font-semibold` | 18 px |
| Texto corrido | `text-base` | 16 px |
| Secundário (categoria, data) | `text-sm text-ink-muted` | 14 px |
| Legenda, rótulo da barra | `text-xs` | 12 px |
| Nota | `text-sm font-semibold`, pílula `bg-accent text-on-accent` | 14 px |

Evite rótulos em caixa alta e realce de uma palavra só num título.

## Espaçamento, raios e sombra

- **Espaçamento:**
  - escala padrão de 4 px do Tailwind;
  - margem lateral das telas: `px-4` (16 px);
  - dentro do cartão: `p-4`;
  - entre cartões: `gap-3` (12 px).
- **Área de toque:** mínimo de 44 px (`min-h-11`, `size-11`), pela seção 13.
- **Raios:**
  - `rounded-card` (24 px): cartões;
  - `rounded-control` (pílula): botões, ocasiões, abas e a barra inferior;
  - `rounded-2xl` (16 px): o quadrado do ícone de categoria.
- **Sombra:** `shadow-glow`, a luz âmbar, só no que está "aceso". Não há outras sombras.

## Componentes

| Peça | Como é | Onde |
| --- | --- | --- |
| **Barra inferior** | Pílula `bg-surface` com contorno `line`, flutuando sobre o conteúdo. A aba ativa mostra ícone e nome em `bg-glow`; as outras, só o ícone (o nome fica para leitores de tela). O Registrar é o círculo `bg-accent` com `shadow-glow`: a única luz da tela. | `bottom-nav.tsx` |
| **Cartão** | `rounded-card bg-surface p-4`, sem contorno nem sombra. | Feed, Quero ir, Perfil |
| **Nota** | Pílula `bg-accent text-on-accent`; leitores de tela ouvem "Nota 4,5". | `rating-pill.tsx` |
| **Ícone de categoria** | Quadrado `rounded-2xl bg-glow text-accent`, sem brilho. | `category-icon.tsx` |
| **Botão principal** | Pílula `bg-accent text-on-accent`, pelo menos 48 px de altura. | Registrar, mapa vazio |
| **Ocasião e nota no formulário** | Pílulas com contorno `line`. Escolhida: a nota acende em `bg-accent`, a ocasião em `bg-glow`, e as duas ganham contorno `accent`, para não depender só da cor. | `visit-form.tsx` |
| **Cartão do mapa** | O que foi tocado no mapa ou na lista: `rounded-card bg-surface`, contorno `line`. No celular, embaixo, no lugar da legenda; no computador, à direita. Esc fecha. | `map-view.tsx` |
| **Foco do teclado** | Contorno de 2 px em `accent`, também nos pinos do mapa. | Todos os controles |

A barra flutua, então toda tela reserva espaço embaixo (o `main` do layout já faz isso). O mapa é a exceção: ele ocupa a tela inteira, por baixo da barra.

**Texto do próprio mapa** (como a atribuição): segue o tema, com `text-ink` sobre `bg-surface` quase opaco.

## Direções das próximas telas

Escolhidas pelo Victor em 16/12/2026, na Fatia 4.1, entre duas versões de cada tela. Ainda não estão no app: cada uma entra na fatia indicada. Os protótipos saíram do app e ficam no histórico do git (`web/src/app/prototipos/`, commit `ded2e3a`), para consultar com `git show ded2e3a:web/src/app/prototipos/feed/page.tsx`, por exemplo.

### Mapa (Fatia 6)

No app desde a Entrega 2 da Fatia 6 (veja "Pinos no mapa"). O cartão ainda não tem foto: as fotos chegam na Fatia 7.

Os pinos da versão B sobre o mapa da versão A.

- **Pino:** pílula `bg-accent text-on-accent` com o ícone da categoria e a nota, e contorno claro (`surface` no tema claro, `ink` no escuro).
- **Sem sobreposição:** os lugares de nota maior ganham a pílula. Quem cairia por cima de uma delas vira um ponto pequeno, com área de toque de 44 px.
- **Mapa base:** acompanha o tema do app, com os estilos do OpenFreeMap `positron` (claro) e `fiord` (escuro).
- **Nomes dos bairros no `fiord`:** usam a cor `ink`. A cor original do estilo é azul sobre azul e quase não se lê.
- **Lugar escolhido:** cartão com a foto, o nome, a nota e a data. No celular, embaixo; no computador, à direita.
- **Lista dos lugares:** sempre à esquerda no computador; no celular, atrás do botão "Ver lista".

| Par | Contraste |
| --- | --- |
| Pílula sobre o `positron` | 4,7:1 |
| Pílula sobre o `fiord` | 4,0:1 |
| Nome do bairro no `fiord`, cor original | 2,4:1 |
| Nome do bairro no `fiord`, com `ink` | 6,9:1 |

### Perfil (Fatia 8)

Versão A, capa e diário.

- **Topo:** capa, avatar, nome, bio e os três números (lugares, visitas e cidades).
- **Favoritos:** quatro lugares lado a lado, em retratos 3:4 com a nota.
- **Abas:** Diário, Listas e Quero ir. O diário é uma lista separada por mês, com o dia em destaque, a miniatura, o nome e a nota.
- **No computador:** o topo vira uma coluna fixa à esquerda, e os favoritos e as abas ficam à direita.

### Feed (Fatia 9)

Versão A, a lista do mais recente.

- **Visita com foto:** a foto vem grande, em 4:3. **Sem foto:** o ícone da categoria fica ao lado do nome.
- **"Em alta" no celular:** fileira que rola para o lado, depois da segunda visita.
- **"Em alta" no computador:** coluna à direita, com os seus últimos lugares embaixo.

### Em todas as telas

- A barra de navegação fica embaixo também no computador.
- O carregamento tem o formato do conteúdo (blocos no lugar da foto, do nome e da nota), e não um texto.
- Lugar sem foto mostra o ícone da categoria sobre `bg-glow`.

## Exemplo

```tsx
<article className="rounded-card bg-surface p-4">
  <h3 className="text-lg font-semibold text-ink">Cervejaria Württemberg</h3>
  <p className="text-sm text-ink-muted">Cervejaria em Juiz de Fora</p>
  <span className="rounded-control bg-accent px-2.5 py-0.5 text-sm font-semibold text-on-accent">4,5</span>
</article>
```

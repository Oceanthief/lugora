# 0016. Mapa de países: contornos num arquivo do app

- **Status:** aceita (Fatia 6)
- **Data:** 2026-12-17

## Contexto

A seção 7.4 pede os países como polígonos, pintados pela faixa de lugares distintos. Os contornos existem no banco (`countries.boundary`, 93 MB no banco local), mas a nuvem gratuita já usa 357 MB de 500 MB. Também faltava decidir dois casos que a base do Overture traz:

- **Territórios** (Porto Rico, Groenlândia, Hong Kong): 53 na base, sem contorno no banco. Até a Entrega 2, contavam como cidade, mas não como país.
- **Áreas em disputa**: 21 países da base com código X (Cisjordânia, Faixa de Gaza, Colinas de Golã, Kosovo). Jerusalém fica na Cisjordânia. Até a Entrega 2, cada uma contava como um país.

## Opções consideradas

1. **Servir os contornos do banco, por uma função:** uma fonte só. Contra: cada abertura do mapa leria megabytes do banco, e simplificar no banco exigiria outra coluna, que ocupa espaço na nuvem.
2. **Tiles vetoriais próprios (PMTiles):** o padrão para mapas grandes. Contra: mais uma ferramenta e um serviço de arquivos para manter, para 250 contornos que só aparecem de longe.
3. **Um arquivo GeoJSON simplificado, gerado pelo pipeline, em `web/public`:** a Vercel o entrega comprimido e o navegador o guarda. Contra: muda só quando alguém roda o pipeline de novo.

## Decisão

**Opção 3.** O `pipelines/overture/gerar_mapa_paises.py` lê os limites dos países e dos territórios do Overture e grava `web/public/paises.geojson`:

- tira as ilhas menores que 300 km², mas mantém sempre a maior parte de cada país, por menor que ele seja;
- simplifica todas as fronteiras juntas (tolerância de 0,1°, cerca de 11 km). Cada fronteira é simplificada uma vez só e serve aos dois vizinhos, então não abre fresta entre eles;
- arredonda as coordenadas em 2 casas. País que sumiria assim, como o Vaticano, ganha 4 casas.

Resultado na release 2026-10-21.0: 252 contornos, 515 KB, ou 164 KB comprimidos. O app só baixa o arquivo quando a aba Viagens tem um país para pintar.

**Quem conta como país** (decisões do Victor em 17/12/2026):

- **Território conta como país à parte.** Porto Rico é pintado separado dos EUA, como no padrão ISO de códigos de país.
- **Área em disputa não conta como país.** A cidade dela conta como cidade e aparece com o aviso "(área em disputa)". O mapa não pinta a área. A exceção é o Kosovo (XK), que o padrão de nomes de país já trata como país. Os três territórios com código X (Santo Eustáquio, Saba e Jan Mayen) contam, porque são territórios, não áreas em disputa.

A regra fica em `web/src/lib/countries.ts` e vale para o mapa, a lista e o perfil. Um teste confere o arquivo gerado contra ela: todo código X do arquivo tem que contar como país.

## Consequências

- **Licença:** o arquivo é uma base derivada do OpenStreetMap e fica público. A ODbL pede que ele siga com a mesma licença (seção 10): o próprio arquivo declara `ODbL-1.0` e o crédito. No mapa, a atribuição ganha "Países: Overture Maps Foundation", ao lado do crédito do OpenStreetMap que o mapa base já mostra. No celular, a atribuição passa a ocupar duas linhas, e os cartões de baixo subiram para ela continuar à vista.
- **Atualização:** release nova do Overture? Rode o `importar_divisoes.py` e depois o `gerar_mapa_paises.py`, e confira no PR quais países mudaram (o arquivo tem um país por linha).
- **De perto, a cor some:** a fronteira simplificada não serve para o zoom de rua. A cor dos países vai sumindo do zoom 4 ao 8, antes de as pílulas dos lugares aparecerem, no zoom 9.
- **Revisar** se o mapa público de perfil (seção 9.3) precisar de países com mais detalhe, ou se o arquivo passar de 600 KB (um teste avisa).

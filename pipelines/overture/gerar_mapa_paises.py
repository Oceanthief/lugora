"""Gera os contornos dos países para o mapa de Viagens (Fatia 6, ADR 0016).

Lê os limites dos países (a cópia que o importar_divisoes.py baixa) e os dos territórios, do tema
divisions do Overture. Tira as ilhas pequenas, simplifica as fronteiras todas juntas, para não abrir
fresta entre vizinhos, e grava web/public/paises.geojson. Não usa o banco.

    python gerar_mapa_paises.py                  # usa a cópia local, se houver
    python gerar_mapa_paises.py --atualizar      # baixa de novo os territórios
    python gerar_mapa_paises.py --release AAAA-MM-DD.0

Limites © OpenStreetMap contributors (ODbL), via Overture Maps Foundation.
"""

from __future__ import annotations

import argparse
import gzip
import json
import re
import sys
import time
from collections.abc import Iterable
from pathlib import Path

import duckdb

from importar_divisoes import BASE_DIR, DATA_DIR, DEFAULT_RELEASE, S3_URL, check_columns, connect, copy_to_parquet

OUTPUT_FILE = BASE_DIR.parents[1] / "web" / "public" / "paises.geojson"

# Ilha menor que isto sai do arquivo. A maior parte de cada país fica sempre, por menor que seja.
MIN_PART_KM2 = 300
# Quanto a fronteira pode desviar, em graus (0,1° ≈ 11 km): o app só pinta os países de longe.
TOLERANCE_DEGREES = 0.1
# Casas decimais das coordenadas (0,01° ≈ 1 km). Um anel que se desfaz assim usa FINE_DECIMALS.
DECIMALS = 2
FINE_DECIMALS = 4
# O Overture marca com código X as áreas em disputa (Cisjordânia, Golã). Elas não contam como país
# (decisão do Victor, 17/12/2026). O Kosovo conta: o padrão de nomes de país já o trata assim.
# Os territórios com código X (Saba, Jan Mayen) vêm de outro tipo de divisão e sempre entram.
X_CODES_THAT_COUNT = frozenset({"XK"})
ATTRIBUTION = "© OpenStreetMap contributors (ODbL), via Overture Maps Foundation"
# O arquivo é uma base derivada e fica público: a ODbL pede que ele siga com a mesma licença (seção 10).
LICENSE = "ODbL-1.0"
# Menos que isto é sinal de download incompleto: melhor parar do que gravar um mapa sem países.
MIN_EXPECTED_FEATURES = 240


# ─── Regras (sem rede nem banco, cobertas pelo pytest) ───────────────────────
def is_disputed_area(code: str, is_territory: bool) -> bool:
    """Área em disputa: código X de um país, e não de um território, que não seja o Kosovo."""
    return not is_territory and re.fullmatch(r"X[A-Z]", code) is not None and code not in X_CODES_THAT_COUNT


def round_ring(ring: Iterable[Iterable[float]], decimals: int) -> list[list[float]]:
    """Arredonda as coordenadas e tira os pontos repetidos em sequência, que o arredondamento cria."""
    rounded: list[list[float]] = []
    for x, y in ring:
        point = [round(x, decimals), round(y, decimals)]
        if not rounded or rounded[-1] != point:
            rounded.append(point)
    return rounded


def is_ring(ring: list[list[float]]) -> bool:
    """Um anel precisa de pelo menos três pontos diferentes e de terminar onde começou."""
    return len(ring) >= 4 and ring[0] == ring[-1]


def round_polygon(polygon: list) -> list | None:
    """Arredonda um polígono: o contorno e os buracos (lagos, enclaves como San Marino na Itália).

    País muito pequeno (Vaticano, Mônaco) se desfaz com poucas casas decimais: ganha mais casas
    em vez de sumir. Buraco que se desfaz sai.
    """
    for decimals in (DECIMALS, FINE_DECIMALS):
        outer = round_ring(polygon[0], decimals)
        if is_ring(outer):
            holes = [ring for ring in (round_ring(hole, decimals) for hole in polygon[1:]) if is_ring(ring)]
            return [outer, *holes]
    return None


def build_collection(polygons: Iterable[tuple[str, bool, str]]) -> dict:
    """Junta os polígonos de cada código num país, sem as áreas em disputa.

    Cada polígono chega como (código, se é território, GeoJSON).
    """
    by_code: dict[str, list] = {}
    for code, is_territory, geojson in polygons:
        if is_disputed_area(code, is_territory):
            continue
        polygon = round_polygon(json.loads(geojson)["coordinates"])
        if polygon:
            by_code.setdefault(code, []).append(polygon)
    return {
        "type": "FeatureCollection",
        "attribution": ATTRIBUTION,
        "license": LICENSE,
        "features": [
            {"type": "Feature", "properties": {"code": code}, "geometry": {"type": "MultiPolygon", "coordinates": parts}}
            for code, parts in sorted(by_code.items())
        ],
    }


def to_text(collection: dict) -> str:
    """Um país por linha: no git, a diferença mostra quais contornos mudaram."""
    header = {key: value for key, value in collection.items() if key != "features"}
    features = ",\n".join(json.dumps(feature, separators=(",", ":")) for feature in collection["features"])
    return json.dumps(header, ensure_ascii=False, separators=(",", ":"))[:-1] + ',"features":[\n' + features + "\n]}\n"


# ─── Overture e DuckDB ───────────────────────────────────────────────────────
def download_territories(con: duckdb.DuckDBPyConnection, release: str, target: Path) -> None:
    source = f"read_parquet('{S3_URL.format(release=release)}', hive_partitioning = 1)"
    check_columns(con, source)
    target.parent.mkdir(parents=True, exist_ok=True)
    print("Baixando os limites dos territórios (leva alguns minutos)...")
    copy_to_parquet(
        con,
        f"SELECT country AS iso_code, geometry FROM {source} WHERE subtype = 'dependency' AND class = 'land'",
        target,
    )


def simplify(con: duckdb.DuckDBPyConnection, countries: Path, territories: Path) -> list[tuple[str, bool, str]]:
    """Os polígonos simplificados, como (código, se é território, GeoJSON).

    Os territórios não se sobrepõem aos países, só encostam na fronteira: dá para simplificar tudo
    como uma cobertura, em que cada fronteira é simplificada uma vez só e serve aos dois vizinhos.
    As áreas em disputa entram aqui, para as fronteiras em volta delas continuarem certas.
    """
    con.execute(
        f"""
        CREATE TEMP TABLE kept AS
        WITH areas AS (
            SELECT iso_code AS code, false AS is_territory, geometry FROM read_parquet('{countries.as_posix()}')
            UNION ALL
            SELECT iso_code, true, geometry FROM read_parquet('{territories.as_posix()}')
        ),
        parts AS (
            SELECT code, is_territory, part.geom AS geom
            FROM (SELECT code, is_territory, unnest(ST_Dump(geometry)) AS part FROM areas)
        ),
        measured AS (
            SELECT code, is_territory, geom, ST_Area_Spheroid(geom) / 1e6 AS km2 FROM parts
        ),
        ranked AS (
            SELECT *, row_number() OVER (PARTITION BY code ORDER BY km2 DESC) AS position FROM measured
        )
        SELECT code, any_value(is_territory) AS is_territory, ST_Collect(list(geom)) AS geom
        FROM ranked
        WHERE position = 1 OR km2 >= {MIN_PART_KM2}
        GROUP BY code
        """
    )
    codes, territory_flags, simplified = con.execute(
        f"""
        SELECT list(code ORDER BY code), list(is_territory ORDER BY code),
               ST_CoverageSimplify(list(geom ORDER BY code), {TOLERANCE_DEGREES}, true)
        FROM kept
        """
    ).fetchone()
    con.execute("CREATE TEMP TABLE simplified (geom GEOMETRY)")
    con.execute("INSERT INTO simplified VALUES (?)", [simplified])
    # Cada elemento da coleção é um país, na mesma ordem dos códigos: path[1] diz qual.
    rows = con.execute(
        "SELECT part.path[1], ST_AsGeoJSON(part.geom) FROM (SELECT unnest(ST_Dump(geom)) AS part FROM simplified)"
    ).fetchall()
    return [(codes[index - 1], territory_flags[index - 1], geojson) for index, geojson in rows]


def write_atomically(text: str, target: Path) -> None:
    partial = target.with_suffix(".parcial")
    with partial.open("w", encoding="utf-8", newline="\n") as file:
        file.write(text)
    partial.replace(target)


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--release", default=DEFAULT_RELEASE)
    parser.add_argument("--atualizar", action="store_true", help="baixa de novo os territórios, mesmo com cópia local")
    args = parser.parse_args()

    started = time.time()
    snapshot_dir = DATA_DIR / f"divisoes-{args.release}"
    countries = snapshot_dir / "paises.parquet"
    territories = snapshot_dir / "territorios.parquet"
    if not countries.exists():
        raise SystemExit(f"Falta {countries}. Rode antes o importar_divisoes.py, que baixa os limites dos países.")

    con = connect()
    con.execute("SET enable_progress_bar = false")
    if args.atualizar or not territories.exists():
        download_territories(con, args.release, territories)
    else:
        print(f"Usando a cópia local da release {args.release}.")

    print("Simplificando as fronteiras...")
    polygons = simplify(con, countries, territories)
    collection = build_collection(polygons)
    features = len(collection["features"])
    if features < MIN_EXPECTED_FEATURES:
        raise SystemExit(f"Só {features} países e territórios: o download parece incompleto. Nada foi gravado.")

    text = to_text(collection)
    write_atomically(text, OUTPUT_FILE)

    disputed = sorted({code for code, is_territory, _ in polygons if is_disputed_area(code, is_territory)})
    size_kb = len(text.encode()) / 1024
    gzip_kb = len(gzip.compress(text.encode())) / 1024
    print(f"\nPaíses e territórios no arquivo: {features}")
    print(f"Áreas em disputa, fora do arquivo: {len(disputed)} ({', '.join(disputed)})")
    print(f"Arquivo: {OUTPUT_FILE.relative_to(BASE_DIR.parents[1]).as_posix()}, {size_kb:.0f} KB ({gzip_kb:.0f} KB comprimido)")
    print(f"Tempo: {time.time() - started:.0f} s")
    print(ATTRIBUTION)


if __name__ == "__main__":
    main()

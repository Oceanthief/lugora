"""Carrega as cidades do exterior no Postgres, para o "Já estive" (Fatia 6, ADR 0015).

Lê o tema divisions do Overture como pontos (sem contorno), escolhe as cidades mais conhecidas de
cada país e grava no banco indicado em LUGORA_DB_URL (arquivo .env local). Também põe as cidades
do Brasil no ponto da sede, em vez do meio do município. Rode depois do importar_divisoes.py.
Rodar de novo a mesma release não duplica nem apaga nada.

    python importar_cidades_mundo.py                     # usa a cópia local, se houver
    python importar_cidades_mundo.py --atualizar         # baixa de novo
    python importar_cidades_mundo.py --release AAAA-MM-DD.0

Cidades © OpenStreetMap contributors (ODbL), via Overture Maps Foundation.
"""

from __future__ import annotations

import argparse
import csv
import math
import os
import re
import sys
import time
import unicodedata
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

import duckdb
from dotenv import load_dotenv

from comum import STAGING_SCHEMA, attach_database, normalize_name, query_remote, redact_credentials, run_remote
from importar_divisoes import BASE_DIR, DATA_DIR, DEFAULT_RELEASE, connect, copy_to_parquet

S3_URL = "s3://overturemaps-us-west-2/release/{release}/theme=divisions/type=division/*"
REQUIRED_COLUMNS = {
    "id", "geometry", "country", "region", "subtype", "class", "names", "wikidata", "cartography",
}

# O corte (ADR 0015). "prominence" vai de 0 a 100 no Overture e junta população e importância.
MIN_PROMINENCE = 35
# A partir daqui, a cidade entra mesmo sem página na Wikidata.
WELL_KNOWN_PROMINENCE = 40
# Destino pequeno, mas conhecido (Ubud, Punta Cana): o nome dele existe em vários idiomas.
MIN_LANGUAGES = 8
# O mesmo nome, na mesma região e a menos desta distância, é a mesma cidade escrita duas vezes.
SAME_CITY_KM = 50

# Nomes na grafia do Brasil, outros nomes (a ilha, para quem procura "Aruba") e os poucos destinos
# que o corte deixaria de fora. Toda cidade desta lista entra.
ADJUSTMENTS_FILE = BASE_DIR / "cidades_ajustes.csv"
# Regiões com tradução ruim no Overture ("Ilhas Balearic").
REGION_NAMES = {"ES-CN": "Canárias", "ES-IB": "Ilhas Baleares", "US-NY": "Nova York"}
# Em Portugal, o nome da freguesia traz a lista das antigas: "Évora (São Mamede, Sé, ...)".
PARISH_LIST = re.compile(r"\s*\([^)]*\)\s*$")


# ─── Regras de seleção (sem rede nem banco, cobertas pelo pytest) ────────────
@dataclass(frozen=True)
class Division:
    gers_id: str
    country: str
    region: str | None
    settlement: str | None
    name: str
    name_pt: str | None
    name_pt_br: str | None
    name_en: str | None
    languages: int
    has_wikidata: bool
    prominence: int
    longitude: float
    latitude: float


@dataclass(frozen=True)
class Adjustment:
    name: str
    other_names: tuple[str, ...] = ()


@dataclass(frozen=True)
class WorldCity:
    gers_id: str
    country: str
    name: str
    other_names: tuple[str, ...]
    state: str | None
    prominence: int
    longitude: float
    latitude: float


def is_latin(text: str | None) -> bool:
    """Dá para ler: tem letras, e todas são do nosso alfabeto."""
    letters = [char for char in text or "" if char.isalpha()]
    return bool(letters) and all(unicodedata.name(char, "").startswith("LATIN") for char in letters)


def is_listed(division: Division) -> bool:
    """O corte: as mais conhecidas e os destinos pequenos com nome em vários idiomas."""
    if division.prominence >= WELL_KNOWN_PROMINENCE:
        return True
    if not division.has_wikidata:
        return False
    if division.prominence >= MIN_PROMINENCE:
        return True
    return division.settlement in ("city", "town") and division.languages >= MIN_LANGUAGES


def clean_name(name: str | None, country: str) -> str:
    text = " ".join((name or "").replace(";", ",").split())
    return PARISH_LIST.sub("", text) if country == "PT" else text


def choose_names(division: Division, adjustment: Adjustment | None) -> tuple[str, tuple[str, ...]] | None:
    """O nome que a pessoa lê e os outros que a busca aceita.

    Vale a correção; depois o nome em português, o original e o em inglês. O "pt" do Overture
    segue Portugal, mas o "pt-BR" costuma repetir o inglês ("London"): ele fica só para a busca.
    """
    known = [clean_name(name, division.country) for name in (division.name_pt, division.name, division.name_en, division.name_pt_br)]
    readable = [name for name in known if is_latin(name)]
    if adjustment:
        readable = [adjustment.name, *adjustment.other_names, *readable]
    if not readable:
        return None

    chosen = readable[0]
    seen = {normalize_name(chosen)}
    others = []
    for name in readable[1:]:
        key = normalize_name(name)
        if key and key not in seen:
            seen.add(key)
            others.append(name)
    return chosen, tuple(others)


def region_name(name_pt_br: str | None, name_pt: str | None, name: str | None, name_en: str | None) -> str | None:
    """O estado ou a região, para separar cidades de mesmo nome: Orlando, Flórida.

    O "pt-BR" vale quando é mesmo uma tradução: se repete o inglês ("Bavaria"), o "pt" costuma
    estar certo ("Baviera").
    """
    translated = name_pt_br if name_pt_br != name_en else None
    known = (translated, name_pt, name, name_en)
    return next((" ".join(text.split()) for text in known if is_latin(text)), None)


def distance_km(a: WorldCity, b: WorldCity) -> float:
    latitude = math.radians((a.latitude + b.latitude) / 2)
    return 111.2 * math.hypot(a.latitude - b.latitude, (a.longitude - b.longitude) * math.cos(latitude))


def drop_repeated(cities: list[WorldCity]) -> list[WorldCity]:
    """Fica a mais conhecida de cada grupo de mesmo nome, mesma região e quase no mesmo lugar."""
    groups: dict[tuple[str, str | None, str], list[WorldCity]] = defaultdict(list)
    for city in sorted(cities, key=lambda city: (-city.prominence, city.gers_id)):
        kept = groups[(city.country, city.state, normalize_name(city.name))]
        if all(distance_km(city, other) > SAME_CITY_KM for other in kept):
            kept.append(city)
    return [city for kept in groups.values() for city in kept]


def select_cities(
    divisions: list[Division], regions: dict[str, str], adjustments: dict[str, Adjustment]
) -> list[WorldCity]:
    cities = []
    for division in divisions:
        adjustment = adjustments.get(division.gers_id)
        if not adjustment and not is_listed(division):
            continue
        names = choose_names(division, adjustment)
        if not names:
            continue
        name, others = names
        state = regions.get(division.region or "")
        if state and normalize_name(state) in {normalize_name(known) for known in (name, *others)}:
            state = None  # "Tóquio, Tóquio" e "Pequim, Beijing" não ajudam ninguém
        cities.append(
            WorldCity(
                division.gers_id, division.country, name, others, state,
                division.prominence, division.longitude, division.latitude,
            )
        )
    return drop_repeated(cities)


def read_adjustments(path: Path) -> dict[str, Adjustment]:
    with path.open(encoding="utf-8", newline="") as file:
        rows = list(csv.DictReader(file, delimiter=";"))
    adjustments = {}
    for row in rows:
        if row["gers_id"] in adjustments:
            raise ValueError(f"Cidade repetida em {path.name}: {row['nome']}")
        others = tuple(name.strip() for name in row["outros_nomes"].split("|") if name.strip())
        adjustments[row["gers_id"]] = Adjustment(row["nome"].strip(), others)
    return adjustments


# ─── Download (Overture) ─────────────────────────────────────────────────────
def download_snapshot(con: duckdb.DuckDBPyConnection, release: str, snapshot_dir: Path) -> None:
    source = f"read_parquet('{S3_URL.format(release=release)}', hive_partitioning = 1)"
    absent = REQUIRED_COLUMNS - {row[0] for row in con.execute(f"DESCRIBE SELECT * FROM {source}").fetchall()}
    if absent:
        raise SystemExit(f"O esquema do Overture mudou. Colunas ausentes: {sorted(absent)}")
    snapshot_dir.mkdir(parents=True, exist_ok=True)

    print("Baixando as cidades do mundo (leva alguns minutos)...")
    # Fora do corte, só interessa o que a lista de ajustes pede. O corte fino fica em is_listed.
    wanted = ", ".join(f"'{gers_id}'" for gers_id in read_adjustments(ADJUSTMENTS_FILE))
    copy_to_parquet(
        con,
        f"""
        SELECT id AS gers_id, country, region, subtype, class AS settlement,
               names.primary AS name,
               names.common['pt'] AS name_pt,
               names.common['pt-BR'] AS name_pt_br,
               names.common['en'] AS name_en,
               coalesce(cardinality(names.common), 0) AS languages,
               wikidata IS NOT NULL AS has_wikidata,
               coalesce(cartography.prominence, 0) AS prominence,
               ST_X(geometry) AS longitude, ST_Y(geometry) AS latitude
        FROM {source}
        WHERE subtype IN ('region', 'dependency')
           OR id IN ({wanted})
           OR (subtype = 'locality' AND (
                country = 'BR'
                OR cartography.prominence >= {MIN_PROMINENCE}
                OR (class IN ('city', 'town') AND cardinality(names.common) >= {MIN_LANGUAGES})
              ))
        """,
        snapshot_dir / "cidades_mundo.parquet",
    )


def read_divisions(con: duckdb.DuckDBPyConnection, path: str, adjusted: set[str]) -> list[Division]:
    rows = con.execute(
        f"""
        SELECT gers_id, country, region, settlement, name, name_pt, name_pt_br, name_en,
               languages, has_wikidata, prominence, longitude, latitude
        FROM read_parquet('{path}')
        WHERE country <> 'BR' AND (subtype = 'locality' OR list_contains(?, gers_id))
        """,
        [sorted(adjusted)],
    ).fetchall()
    return [Division(*row) for row in rows]


def read_regions(con: duckdb.DuckDBPyConnection, path: str) -> dict[str, str]:
    rows = con.execute(
        f"""
        SELECT region, name_pt_br, name_pt, name, name_en
        FROM read_parquet('{path}')
        WHERE subtype = 'region' AND region IS NOT NULL
        ORDER BY prominence, gers_id DESC
        """
    ).fetchall()
    names = ((region, region_name(*known)) for region, *known in rows)
    return {region: name for region, name in names if name} | REGION_NAMES


# ─── Escrita no Postgres ─────────────────────────────────────────────────────
TERRITORY_CHANGES = f"""
    select
      count(*) filter (where c.id is null),
      count(*) filter (where c.id is not null and c.name is distinct from s.name),
      count(*)
    from {STAGING_SCHEMA}.territories as s
    left join public.countries as c on c.iso_code = s.iso_code
"""

# Um código que já é país continua país: só entra território novo ou que já era território.
UPSERT_TERRITORIES = f"""
    insert into public.countries (iso_code, name, is_territory)
    select iso_code, name, true from {STAGING_SCHEMA}.territories
    on conflict (iso_code) do update
      set name = excluded.name
      where public.countries.is_territory and public.countries.name is distinct from excluded.name
"""

CITY_DIFFERS = """
    (c.name, c.other_names, c.state, c.country_id, c.prominence, c.location::text)
    is distinct from
    (s.name, s.other_names, s.state, country.id, s.prominence::smallint, s.location::text)
"""

CITY_CHANGES = f"""
    select
      count(*) filter (where c.id is null),
      count(*) filter (where c.id is not null and {CITY_DIFFERS}),
      count(*)
    from {STAGING_SCHEMA}.world_cities as s
    join public.countries as country on country.iso_code = s.country
    left join public.cities as c on c.gers_id = s.gers_id
"""

UPDATE_CITIES = f"""
    update public.cities as c
    set name = s.name, other_names = s.other_names, state = s.state, country_id = country.id,
        prominence = s.prominence, location = s.location
    from {STAGING_SCHEMA}.world_cities as s
    join public.countries as country on country.iso_code = s.country
    where c.gers_id = s.gers_id and {CITY_DIFFERS}
"""

INSERT_CITIES = f"""
    insert into public.cities (gers_id, name, other_names, state, country_id, prominence, location)
    select s.gers_id, s.name, s.other_names, s.state, country.id, s.prominence, s.location
    from {STAGING_SCHEMA}.world_cities as s
    join public.countries as country on country.iso_code = s.country
    on conflict (gers_id) do nothing
"""

# A sede só vale se estiver dentro do município: um ponto errado tiraria a cidade do lugar.
BRAZIL_MATCH = f"""
    from {STAGING_SCHEMA}.brazil_seats as s
    where c.gers_id = s.gers_id
      and c.boundary is not null
      and extensions.ST_Intersects(c.boundary, s.location)
      and (c.prominence, c.location::text) is distinct from (s.prominence::smallint, s.location::text)
"""

BRAZIL_CHANGES = f"""
    select
      0,
      (select count(*) from public.cities as c where exists (select 1 {BRAZIL_MATCH})),
      (select count(*) from public.cities as c join {STAGING_SCHEMA}.brazil_seats as s on s.gers_id = c.gers_id)
"""

UPDATE_BRAZIL = f"update public.cities as c set prominence = s.prominence, location = s.location {BRAZIL_MATCH}"


def add_location_column(con: duckdb.DuckDBPyConnection, table: str) -> None:
    run_remote(con, f"alter table {STAGING_SCHEMA}.{table} add column location extensions.geography(Point, 4326)")
    run_remote(
        con,
        f"""
        update {STAGING_SCHEMA}.{table}
        set location = extensions.ST_SetSRID(extensions.ST_MakePoint(longitude, latitude), 4326)::extensions.geography
        """,
    )


def write_to_postgres(con: duckdb.DuckDBPyConnection, cities: list[WorldCity], path: str) -> dict[str, tuple]:
    try:
        # As tabelas de passagem ficam fora do public e somem no final, mesmo se der erro.
        run_remote(con, f"drop schema if exists {STAGING_SCHEMA} cascade")
        run_remote(con, f"create schema {STAGING_SCHEMA}")
        con.execute("CALL postgres_clear_cache()")

        con.execute(
            """
            CREATE TEMP TABLE selected (
              gers_id VARCHAR, country VARCHAR, name VARCHAR, other_names VARCHAR, state VARCHAR,
              prominence INTEGER, longitude DOUBLE, latitude DOUBLE
            )
            """
        )
        with (DATA_DIR / "cidades_escolhidas.csv").open("w", encoding="utf-8", newline="") as file:
            writer = csv.writer(file)
            for city in cities:
                writer.writerow(
                    [city.gers_id, city.country, city.name, ";".join(city.other_names), city.state or "",
                     city.prominence, city.longitude, city.latitude]
                )
        con.execute(
            f"""
            INSERT INTO selected
            SELECT gers_id, country, name, nullif(other_names, ''), nullif(state, ''), prominence, longitude, latitude
            FROM read_csv('{(DATA_DIR / "cidades_escolhidas.csv").as_posix()}', header = false, all_varchar = true,
              names = ['gers_id', 'country', 'name', 'other_names', 'state', 'prominence', 'longitude', 'latitude'])
            """
        )

        print("Enviando os dados para o banco...")
        con.execute(f"CREATE TABLE pg.{STAGING_SCHEMA}.world_cities AS SELECT * FROM selected")
        con.execute(
            f"""
            CREATE TABLE pg.{STAGING_SCHEMA}.territories AS
            SELECT country AS iso_code, any_value(coalesce(name_pt, name)) AS name
            FROM read_parquet('{path}')
            WHERE subtype = 'dependency' AND regexp_matches(country, '^[A-Z]{{2}}$')
            GROUP BY country
            """
        )
        con.execute(
            f"""
            CREATE TABLE pg.{STAGING_SCHEMA}.brazil_seats AS
            SELECT gers_id, prominence, longitude, latitude
            FROM read_parquet('{path}')
            WHERE subtype = 'locality' AND country = 'BR'
            """
        )
        add_location_column(con, "world_cities")
        add_location_column(con, "brazil_seats")

        print("Atualizando as tabelas...")
        territories = query_remote(con, TERRITORY_CHANGES)[0]
        run_remote(con, UPSERT_TERRITORIES)
        world = query_remote(con, CITY_CHANGES)[0]
        run_remote(con, UPDATE_CITIES)
        run_remote(con, INSERT_CITIES)
        seats = query_remote(con, BRAZIL_CHANGES)[0]
        run_remote(con, UPDATE_BRAZIL)
        # Sem as estatísticas novas, a primeira busca depois da carga fica lenta.
        run_remote(con, "analyze public.cities")
        return {"territórios": territories, "cidades do exterior": world, "sedes do Brasil": seats}
    finally:
        run_remote(con, f"drop schema if exists {STAGING_SCHEMA} cascade")


REPORT = """
    select
      (select count(*) from public.countries where is_territory),
      (select count(*) from public.cities where boundary is null),
      (select count(distinct country_id) from public.cities where boundary is null),
      (select count(*) from public.cities where boundary is not null),
      pg_size_pretty(pg_total_relation_size('public.cities')),
      pg_size_pretty(pg_database_size(current_database()))
"""


def print_report(con: duckdb.DuckDBPyConnection, changes: dict[str, tuple], started: float) -> None:
    print("\n── Esta execução ──")
    for label, (new, changed, total) in changes.items():
        print(f"{label}: {new} novos, {changed} alterados, {total - new - changed} iguais")

    territories, world, countries, brazil, cities_size, database_size = query_remote(con, REPORT)[0]
    print("\n── O que está no banco ──")
    print(f"Cidades do exterior: {world}, em {countries} países e territórios")
    print(f"Cidades com contorno: {brazil}")
    print(f"Territórios: {territories}")
    print(f"Tabela de cidades: {cities_size} · banco inteiro: {database_size}")
    print(f"\nTempo: {time.time() - started:.0f} s")
    print("Cidades © OpenStreetMap contributors (ODbL), via Overture Maps Foundation.")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--release", default=DEFAULT_RELEASE)
    parser.add_argument("--atualizar", action="store_true", help="baixa de novo, mesmo com cópia local")
    args = parser.parse_args()

    load_dotenv(BASE_DIR / ".env")
    db_url = os.environ.get("LUGORA_DB_URL")
    if not db_url:
        raise SystemExit("Defina LUGORA_DB_URL em pipelines/overture/.env (veja o .env.example).")

    started = time.time()
    con = connect()
    snapshot = DATA_DIR / f"divisoes-{args.release}" / "cidades_mundo.parquet"
    if args.atualizar or not snapshot.exists():
        download_snapshot(con, args.release, snapshot.parent)
    else:
        print(f"Usando a cópia local da release {args.release}.")

    path = snapshot.as_posix()
    adjustments = read_adjustments(ADJUSTMENTS_FILE)
    divisions = read_divisions(con, path, set(adjustments))
    missing = set(adjustments) - {division.gers_id for division in divisions}
    if missing:
        print(f"ATENÇÃO: {len(missing)} ajustes sem cidade na cópia local. Rode com --atualizar: {sorted(missing)}")
    cities = select_cities(divisions, read_regions(con, path), adjustments)
    print(f"Cidades do exterior escolhidas: {len(cities)}")

    attach_database(con, db_url)
    try:
        changes = write_to_postgres(con, cities, path)
        print_report(con, changes, started)
    except duckdb.Error as error:
        # Se a conexão cair no meio da carga, a mensagem original traz a URL com a senha.
        raise SystemExit(f"A gravação no banco falhou: {redact_credentials(str(error), db_url)}") from None


if __name__ == "__main__":
    main()

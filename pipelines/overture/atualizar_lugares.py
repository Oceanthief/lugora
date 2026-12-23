"""Atualiza a base de lugares de Juiz de Fora para uma release nova do Overture (Fatia 10, seção 10).

Lê o changelog da release (o que foi adicionado, removido e alterado) só dentro do município, busca
os registros novos e alterados na própria release e aplica no banco:

- lugar novo entra; se for igual a um que uma pessoa criou, ela ganha o GERS dele (D6); se for igual
  a um que já estava na base, os dois viram um só (D4);
- lugar que sumiu é reencontrado pelo nome e pela distância entre os novos (mudou de GERS) ou vira um
  aviso "fechou de vez" do pipeline (D2), que conta junto com os avisos das pessoas;
- lugar alterado é regravado, sem mexer nas correções das pessoas (D3).

Rodar duas vezes a mesma release dá o mesmo resultado. O changelog compara uma release com a
imediatamente anterior; para pular releases, --completo baixa o snapshot inteiro e compara com o banco.

    python atualizar_lugares.py --release 2026-11-18.0               # pelo changelog
    python atualizar_lugares.py --release 2026-12-16.0 --completo    # pelo snapshot inteiro
    python atualizar_lugares.py --release 2026-12-16.0 --simular     # só mostra o que faria

Dados de lugares: Overture Maps Foundation.
"""

from __future__ import annotations

import argparse
import math
import os
import sys
import time
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path

import duckdb
from dotenv import load_dotenv

from comum import STAGING_SCHEMA, attach_database, normalize_name, query_remote, redact_credentials, run_remote
from importar_lugares import (
    CHANGES,
    DECISIONS_FILE,
    JUIZ_DE_FORA_GERS_ID,
    KEEP_CORRECTIONS,
    MERGE_DISTANCE_M,
    UPSERT,
    CategoryRule,
    Place,
    RawPlace,
    classify,
    clean_address,
    clean_postal_code,
    deduplicate,
    merge_decisions,
    parse_queue_decisions,
    read_category_rules,
    read_decisions,
    read_snapshot,
    read_spreadsheet_text,
    review_pairs,
    write_decisions,
    write_review_file,
    REVIEW_FILE,
)
from relatorio_jf import S3, baixar

CHANGELOG_S3 = "s3://overturemaps-us-west-2/changelog/{release}/theme=places/type=place/change_type=*/*"
# Só estas colunas do Overture entram no Lugora (nome, categoria, posição, endereço). O changelog nunca
# compara sources nem confidence. Uma linha "data_changed" sem a lista de colunas é tratada como relevante.
RELEVANT_COLUMNS = frozenset({"names", "geometry", "addresses", "categories", "basic_category", "taxonomy"})
ADDED, REMOVED, DATA_CHANGED, UNCHANGED = "added", "removed", "data_changed", "unchanged"


@dataclass(frozen=True)
class Change:
    gers_id: str
    change_type: str
    columns_changed: tuple[str, ...] = ()


@dataclass(frozen=True)
class ExistingPlace:
    """Um lugar que já está no banco, com o que a reconciliação precisa saber."""

    id: str
    gers_id: str | None
    name: str
    latitude: float
    longitude: float
    origin: str
    status: str
    merged_gers_ids: tuple[str, ...] = ()
    other_names: str | None = None
    category: str | None = None
    overture_category: str | None = None

    def as_place(self) -> Place:
        """A forma que review_pairs espera. O grupo vem do tipo do Overture, como na carga inicial."""
        raw = RawPlace(self.gers_id or self.id, self.name, self.overture_category, None, self.latitude, self.longitude)
        return Place(raw, self.category, None, True, False)


@dataclass(frozen=True)
class ChangeSet:
    added: tuple[RawPlace, ...] = ()
    changed: tuple[RawPlace, ...] = ()
    removed: tuple[str, ...] = ()


@dataclass
class Plan:
    """O que a atualização vai fazer. Calculado antes de escrever, para o --simular e para os testes."""

    insert: list[Place] = field(default_factory=list)
    update: list[Place] = field(default_factory=list)
    merge: list[tuple[Place, ExistingPlace]] = field(default_factory=list)      # novo igual a um da base
    attach: list[tuple[Place, ExistingPlace]] = field(default_factory=list)     # novo igual a um criado por pessoa (D6)
    reconcile: list[tuple[ExistingPlace, Place]] = field(default_factory=list)  # sumiu, mas voltou com outro GERS
    flag: list[ExistingPlace] = field(default_factory=list)                     # sumiu de vez: aviso (D2)
    ignored_removed: int = 0                                                    # sumiu, mas já não valia (mesclado ou desconhecido)


# ─── Regras puras ────────────────────────────────────────────────────────────
def is_relevant(change: Change) -> bool:
    if change.change_type in (ADDED, REMOVED):
        return True
    if change.change_type != DATA_CHANGED:
        return False
    return not change.columns_changed or bool(RELEVANT_COLUMNS & set(change.columns_changed))


def split_changes(changes: list[Change]) -> tuple[set[str], set[str], set[str]]:
    """Ids a buscar na release (novos e alterados) e ids que sumiram."""
    relevant = [change for change in changes if is_relevant(change)]
    added = {change.gers_id for change in relevant if change.change_type == ADDED}
    changed = {change.gers_id for change in relevant if change.change_type == DATA_CHANGED}
    removed = {change.gers_id for change in relevant if change.change_type == REMOVED}
    return added, changed, removed


def known_ids(existing: list[ExistingPlace]) -> dict[str, ExistingPlace]:
    """Todo GERS que o banco conhece, inclusive os absorvidos numa mesclagem, e a quem pertence."""
    known: dict[str, ExistingPlace] = {}
    for place in existing:
        for gers_id in place.merged_gers_ids:
            known.setdefault(gers_id, place)
    for place in existing:
        if place.gers_id:
            known[place.gers_id] = place
    return known


def changeset_from_snapshot(snapshot: list[RawPlace], existing: list[ExistingPlace]) -> ChangeSet:
    """Sem changelog: compara o snapshot inteiro com o banco. Serve para pular releases."""
    known = known_ids(existing)
    snapshot_ids = {place.gers_id for place in snapshot}
    added = tuple(place for place in snapshot if place.gers_id not in known)
    changed = tuple(place for place in snapshot if place.gers_id in known)
    removed = tuple(
        sorted(
            place.gers_id
            for place in existing
            if place.gers_id and place.status in ("active", "closed") and place.gers_id not in snapshot_ids
        )
    )
    return ChangeSet(added, changed, removed)


def _distance_m(lat_a: float, lng_a: float, lat_b: float, lng_b: float) -> float:
    lat_a, lat_b = math.radians(lat_a), math.radians(lat_b)
    h = math.sin((lat_b - lat_a) / 2) ** 2 + math.cos(lat_a) * math.cos(lat_b) * math.sin(math.radians(lng_b - lng_a) / 2) ** 2
    return 2 * 6_371_000 * math.asin(math.sqrt(h))


class NameGrid:
    """Os lugares do banco por nome normalizado e célula, para achar iguais a até 50 m sem comparar com todos."""

    CELL = 0.0005

    def __init__(self, places: list[ExistingPlace]) -> None:
        self.cells: dict[tuple[str, int, int], list[ExistingPlace]] = defaultdict(list)
        for place in places:
            self.cells[(normalize_name(place.name), *self._cell(place.latitude, place.longitude))].append(place)

    def _cell(self, latitude: float, longitude: float) -> tuple[int, int]:
        return math.floor(latitude / self.CELL), math.floor(longitude / self.CELL)

    def same_name_nearby(self, place: RawPlace, max_distance_m: float = MERGE_DISTANCE_M) -> list[ExistingPlace]:
        name = normalize_name(place.name)
        if not name:
            return []
        row, col = self._cell(place.latitude, place.longitude)
        found = [
            candidate
            for d_row in (-1, 0, 1)
            for d_col in (-1, 0, 1)
            for candidate in self.cells.get((name, row + d_row, col + d_col), ())
            if _distance_m(place.latitude, place.longitude, candidate.latitude, candidate.longitude) <= max_distance_m
        ]
        return sorted(found, key=lambda candidate: candidate.id)


def plan_changes(changes: ChangeSet, existing: list[ExistingPlace], rules: dict[str, CategoryRule], decisions=()) -> Plan:
    """Decide o destino de cada mudança. Puro: nada é escrito aqui."""
    plan = Plan()
    known = known_ids(existing)
    grid = NameGrid([place for place in existing if place.status in ("active", "pending", "closed")])

    # Novos: limpeza (D3) e deduplicação entre eles (D4), como na carga inicial.
    added = deduplicate([classify(raw, rules) for raw in changes.added], decisions)
    by_gers = {place.raw.gers_id: place for place in added}

    # Removidos: primeiro quem voltou com outro GERS, para não virar aviso e lugar novo ao mesmo tempo.
    for gers_id in changes.removed:
        place = known.get(gers_id)
        if place is None or place.gers_id != gers_id or place.status not in ("active", "closed"):
            plan.ignored_removed += 1
            continue
        name = normalize_name(place.name)
        twin = next(
            (
                candidate
                for candidate in sorted(added, key=lambda item: item.raw.gers_id)
                if normalize_name(candidate.raw.name) == name
                and _distance_m(place.latitude, place.longitude, candidate.raw.latitude, candidate.raw.longitude) <= MERGE_DISTANCE_M
            ),
            None,
        )
        if twin is not None:
            plan.reconcile.append((place, twin))
            by_gers.pop(twin.raw.gers_id, None)
        elif place.status == "active":
            plan.flag.append(place)
        else:
            plan.ignored_removed += 1

    # Novos que sobraram: ganham o lugar de uma pessoa (D6), juntam-se a um igual da base (D4) ou entram.
    for place in sorted(by_gers.values(), key=lambda item: item.raw.gers_id):
        if place.raw.gers_id in known:
            if known[place.raw.gers_id].gers_id == place.raw.gers_id:
                plan.update.append(place)  # já conhecido (release repetida ou snapshot anterior): só regrava
            continue
        twins = grid.same_name_nearby(place.raw)
        user_made = [twin for twin in twins if twin.origin == "user" and twin.gers_id is None and twin.status in ("active", "pending")]
        from_base = [twin for twin in twins if twin.origin == "overture" and twin.gers_id]
        if user_made:
            plan.attach.append((place, user_made[0]))
        elif from_base:
            plan.merge.append((place, from_base[0]))
        else:
            plan.insert.append(place)

    # Alterados: só os que o banco conhece pelo GERS atual; a regravação ignora o que não mudou.
    plan.update += [classify(raw, rules) for raw in changes.changed if raw.gers_id in known and known[raw.gers_id].gers_id == raw.gers_id]
    return plan


# ─── Leitura ─────────────────────────────────────────────────────────────────
def connect() -> duckdb.DuckDBPyConnection:
    con = duckdb.connect()
    con.execute(
        "INSTALL postgres; LOAD postgres; INSTALL spatial; LOAD spatial; INSTALL httpfs; LOAD httpfs;"
        " SET s3_region = 'us-west-2'; SET memory_limit = '1GB'; SET threads = 4;"
    )
    return con


def read_city_boundary(con: duckdb.DuckDBPyConnection) -> tuple[tuple[float, float, float, float], str]:
    rows = query_remote(
        con,
        f"""
        select
          extensions.ST_XMin(boundary::extensions.geometry), extensions.ST_YMin(boundary::extensions.geometry),
          extensions.ST_XMax(boundary::extensions.geometry), extensions.ST_YMax(boundary::extensions.geometry),
          extensions.ST_AsText(boundary::extensions.geometry)
        from public.cities where gers_id = '{JUIZ_DE_FORA_GERS_ID}'
        """,
    )
    if not rows:
        raise SystemExit("Juiz de Fora não está em cities. Rode `python importar_divisoes.py`.")
    xmin, ymin, xmax, ymax, wkt = rows[0]
    return (xmin, ymin, xmax, ymax), wkt


def read_changelog(con: duckdb.DuckDBPyConnection, release: str, bbox: tuple[float, float, float, float]) -> list[Change]:
    xmin, ymin, xmax, ymax = bbox
    rows = con.execute(
        f"""
        SELECT id, change_type, columns_changed
        FROM read_parquet('{CHANGELOG_S3.format(release=release)}', hive_partitioning = 1)
        WHERE bbox.xmin BETWEEN ? AND ? AND bbox.ymin BETWEEN ? AND ? AND change_type <> '{UNCHANGED}'
        """,
        [xmin, xmax, ymin, ymax],
    ).fetchall()
    return [Change(gers_id, change_type, tuple(columns or ())) for gers_id, change_type, columns in rows]


def describe_columns(con: duckdb.DuckDBPyConnection, source: str) -> dict[str, str]:
    return {row[0]: row[1] for row in con.execute(f"DESCRIBE SELECT * FROM {source}").fetchall()}


def read_release_places(
    con: duckdb.DuckDBPyConnection, release: str, bbox: tuple[float, float, float, float], boundary_wkt: str, ids: set[str]
) -> list[RawPlace]:
    """Os registros pedidos, direto da release, dentro do município. Sem telefones nem e-mails."""
    if not ids:
        return []
    source = f"read_parquet('{S3.format(release=release, tema='places', tipo='place')}', hive_partitioning = 1)"
    cols = describe_columns(con, source)
    geom = "b.geometry" if "GEOMETRY" in cols.get("geometry", "").upper() else "ST_GeomFromWKB(b.geometry)"
    category = "b.basic_category" if "basic_category" in cols else "b.categories.primary" if "categories" in cols else "NULL"

    con.execute("CREATE OR REPLACE TEMP TABLE wanted (id VARCHAR)")
    con.executemany("INSERT INTO wanted VALUES (?)", [(gers_id,) for gers_id in sorted(ids)])
    xmin, ymin, xmax, ymax = bbox
    rows = con.execute(
        f"""
        SELECT
          b.id, b.names.primary, {category}, b.confidence, ST_Y({geom}), ST_X({geom}),
          b.addresses[1].freeform, b.addresses[1].postcode,
          array_to_string(list_sort(list_distinct(list_transform(b.sources, lambda s: s.dataset))), ' + ')
        FROM {source} AS b
        WHERE b.bbox.xmin BETWEEN ? AND ? AND b.bbox.ymin BETWEEN ? AND ?
          AND b.id IN (SELECT id FROM wanted)
          AND ST_Within({geom}, ST_GeomFromText(?))
        """,
        [xmin, xmax, ymin, ymax, boundary_wkt],
    ).fetchall()
    return [
        RawPlace(gers_id, name, category, confidence, lat, lng, clean_address(address), clean_postal_code(postal_code), tuple((sources or "").split(" + ")) if sources else ())
        for gers_id, name, category, confidence, lat, lng, address, postal_code, sources in rows
    ]


def read_existing(con: duckdb.DuckDBPyConnection) -> list[ExistingPlace]:
    rows = query_remote(
        con,
        """
        select
          place.id::text, place.gers_id, place.name,
          extensions.ST_Y(place.location::extensions.geometry), extensions.ST_X(place.location::extensions.geometry),
          place.origin, place.status, array_to_string(place.merged_gers_ids, ','), place.other_names,
          coalesce(place.category_override, place.category), place.overture_category
        from public.places as place
        where place.status <> 'merged' or cardinality(place.merged_gers_ids) > 0
        """,
    )
    return [
        ExistingPlace(id, gers_id, name, lat, lng, origin, status, tuple(filter(None, (merged or "").split(","))), other_names, category, overture_category)
        for id, gers_id, name, lat, lng, origin, status, merged, other_names, category, overture_category in rows
    ]


def last_import(con: duckdb.DuckDBPyConnection) -> tuple[str | None, bool]:
    rows = query_remote(con, "select release from public.overture_imports order by ran_at desc limit 1")
    return (rows[0][0] if rows else None), bool(rows)


# ─── Escrita ─────────────────────────────────────────────────────────────────
def sql_text(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def stage_places(con: duckdb.DuckDBPyConnection, places: list[Place]) -> None:
    con.execute("CREATE OR REPLACE TEMP TABLE outgoing (gers_id VARCHAR, name VARCHAR, latitude DOUBLE, longitude DOUBLE, address VARCHAR, postal_code VARCHAR, overture_category VARCHAR, category VARCHAR, is_visitable BOOLEAN, is_sensitive BOOLEAN, confidence DOUBLE, sources VARCHAR, merged_gers_ids VARCHAR, other_names VARCHAR)")
    con.executemany(
        "INSERT INTO outgoing VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                p.raw.gers_id, p.raw.name, p.raw.latitude, p.raw.longitude, p.raw.address, p.raw.postal_code,
                p.raw.overture_category, p.category, p.is_visitable, p.is_sensitive, p.raw.confidence,
                " + ".join(p.raw.sources), ",".join(p.merged_gers_ids), " | ".join(p.other_names) or None,
            )
            for p in places
        ],
    )
    con.execute(f"CREATE TABLE pg.{STAGING_SCHEMA}.places AS SELECT * FROM outgoing")
    run_remote(con, f"alter table {STAGING_SCHEMA}.places add column location extensions.geography(Point, 4326)")
    run_remote(con, f"update {STAGING_SCHEMA}.places set location = extensions.ST_SetSRID(extensions.ST_MakePoint(longitude, latitude), 4326)::extensions.geography")


# Um registro alterado chega sem a história do lugar (GERS absorvidos, outros nomes). Ela fica.
KEEP_HISTORY = f"""
    update {STAGING_SCHEMA}.places as s
    set merged_gers_ids = coalesce(
          (select string_agg(distinct g, ',') from unnest(p.merged_gers_ids || string_to_array(s.merged_gers_ids, ',')) as g), ''),
        other_names = coalesce(nullif(s.other_names, ''), p.other_names)
    from public.places as p
    where p.gers_id = s.gers_id
"""

# A mesclagem acrescenta o novo registro a um lugar que já estava na base: o GERS vai para
# merged_gers_ids e o nome, se for outro, para other_names, para a busca continuar achando.
MERGE_INTO = """
    update public.places
    set merged_gers_ids = array_append(merged_gers_ids, {gers}),
        other_names = case when {other_name} is null then other_names else concat_ws(' | ', nullif(other_names, ''), {other_name}) end,
        sources = (select array_agg(distinct s) from unnest(sources || {sources}::text[]) as s)
    where id = {id}::uuid and not ({gers} = any (merged_gers_ids))
"""

# D6: o lugar criado por uma pessoa ganha o GERS da base. Se ainda esperava confirmação, a base confirma.
ATTACH = """
    update public.places
    set gers_id = {gers},
        overture_category = {category},
        confidence = {confidence},
        sources = {sources}::text[],
        verified_by = coalesce(verified_by, 'import'),
        status = case when status = 'pending' then 'active' else status end,
        visible_at = least(visible_at, now())
    where id = {id}::uuid and gers_id is null
"""

# O lugar voltou com outro GERS: troca o identificador e guarda o antigo.
RECONCILE = """
    update public.places
    set gers_id = {new_gers}, merged_gers_ids = array_append(merged_gers_ids, {old_gers})
    where id = {id}::uuid and gers_id = {old_gers}
"""

# D2: o lugar sumiu da base. Um aviso do pipeline, se ainda não houver um pendente.
FLAG = """
    insert into public.place_flags (place_id, kind, source)
    select {id}::uuid, 'closed_permanently', 'import'
    where not exists (
      select 1 from public.place_flags as flag
      where flag.place_id = {id}::uuid and flag.kind = 'closed_permanently' and flag.source = 'import' and flag.status = 'pending'
    )
"""

# A mesma conta de flag_place: com avisos pendentes suficientes (place_close_flags), o lugar sai da
# busca e os avisos ficam confirmados. O atalho da visita antiga (ADR 0014) exige saber quem avisou,
# então fica só em flag_place: o aviso do pipeline sozinho nunca fecha nada.
CLOSE_FLAGGED = """
    with closing as (
      update public.places as place
      set status = 'closed'
      where place.id = any ({ids}::uuid[])
        and place.status = 'active'
        and (
          select count(*) from public.place_flags as flag
          where flag.place_id = place.id and flag.kind = 'closed_permanently' and flag.status = 'pending'
        ) >= (select (parameter.value #>> '{{}}')::int from public.app_parameters as parameter where parameter.key = 'place_close_flags')
      returning place.id
    )
    update public.place_flags as flag
    set status = 'confirmed', resolved_at = now()
    from closing
    where flag.place_id = closing.id and flag.kind = 'closed_permanently' and flag.status = 'pending'
"""


def apply_plan(con: duckdb.DuckDBPyConnection, plan: Plan) -> dict[str, int]:
    counts = {"added": 0, "changed": 0, "merged": 0, "attached": 0, "reconciled": 0, "flagged": 0}
    try:
        run_remote(con, f"drop schema if exists {STAGING_SCHEMA} cascade")
        run_remote(con, f"create schema {STAGING_SCHEMA}")
        con.execute("CALL postgres_clear_cache()")

        for existing, twin in plan.reconcile:
            run_remote(con, RECONCILE.format(id=sql_text(existing.id), new_gers=sql_text(twin.raw.gers_id), old_gers=sql_text(existing.gers_id or "")))
            counts["reconciled"] += 1
        for place, existing in plan.attach:
            run_remote(
                con,
                ATTACH.format(
                    id=sql_text(existing.id), gers=sql_text(place.raw.gers_id),
                    category=sql_text(place.raw.overture_category) if place.raw.overture_category else "null",
                    confidence=repr(place.raw.confidence) if place.raw.confidence is not None else "null",
                    sources=sql_text("{" + ",".join(place.raw.sources) + "}"),
                ),
            )
            counts["attached"] += 1
        for place, existing in plan.merge:
            other_name = place.raw.name if normalize_name(place.raw.name) != normalize_name(existing.name) else None
            run_remote(
                con,
                MERGE_INTO.format(
                    id=sql_text(existing.id), gers=sql_text(place.raw.gers_id),
                    other_name=sql_text(other_name) if other_name else "null",
                    sources=sql_text("{" + ",".join(place.raw.sources) + "}"),
                ),
            )
            counts["merged"] += 1

        # Novos, alterados e reencontrados passam pela mesma regravação da carga inicial, que respeita
        # as correções das pessoas e não toca no que não mudou.
        staged = plan.insert + plan.update + [twin for _, twin in plan.reconcile]
        if staged:
            stage_places(con, staged)
            run_remote(con, KEEP_HISTORY)
            run_remote(con, KEEP_CORRECTIONS)
            new, changed, _ = query_remote(con, CHANGES)[0]
            run_remote(con, UPSERT)
            counts["added"], counts["changed"] = new, changed

        if plan.flag:
            for place in plan.flag:
                before = query_remote(con, f"select count(*) from public.place_flags where place_id = {sql_text(place.id)}::uuid and source = 'import' and status = 'pending'")[0][0]
                run_remote(con, FLAG.format(id=sql_text(place.id)))
                if before == 0:
                    counts["flagged"] += 1
            ids = "{" + ",".join(place.id for place in plan.flag) + "}"
            run_remote(con, CLOSE_FLAGGED.format(ids=sql_text(ids)))
        return counts
    finally:
        run_remote(con, f"drop schema if exists {STAGING_SCHEMA} cascade")


def record_import(con: duckdb.DuckDBPyConnection, release: str, previous: str | None, source: str, counts: dict[str, int], removed: int, in_review: int, not_visitable: int) -> None:
    run_remote(
        con,
        f"""
        insert into public.overture_imports (release, previous_release, source, added, removed, changed, reconciled, flagged, merged, attached, in_review, not_visitable)
        values ({sql_text(release)}, {sql_text(previous) if previous else 'null'}, {sql_text(source)}, {counts['added']}, {removed}, {counts['changed']},
                {counts['reconciled']}, {counts['flagged']}, {counts['merged']}, {counts['attached']}, {in_review}, {not_visitable})
        """,
    )


def print_plan(plan: Plan, changes: ChangeSet, release: str, previous: str | None, source: str) -> None:
    print(f"\n── Release {release} (anterior: {previous or 'desconhecida'}), pelo {source} ──")
    print(f"Mudanças dentro do município: {len(changes.added)} novos, {len(changes.changed)} alterados, {len(changes.removed)} removidos")
    print(f"Novos que entram: {len(plan.insert)} · que se juntam a um lugar da base: {len(plan.merge)} · que confirmam um lugar criado por pessoa: {len(plan.attach)}")
    print(f"Removidos reencontrados com outro GERS: {len(plan.reconcile)} · que viram aviso 'fechou de vez': {len(plan.flag)} · ignorados: {plan.ignored_removed}")
    print(f"Alterados a regravar (só o que mudou de fato conta): {len(plan.update)}")
    for place in plan.flag[:20]:
        print(f"  aviso: {place.name}")
    if len(plan.flag) > 20:
        print(f"  … e mais {len(plan.flag) - 20}")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--release", required=True, help="a release nova, como 2026-12-16.0")
    parser.add_argument("--completo", action="store_true", help="baixa o snapshot inteiro e compara com o banco, em vez de ler o changelog")
    parser.add_argument("--simular", action="store_true", help="mostra o que faria, sem escrever")
    parser.add_argument("--forcar", action="store_true", help="aplica de novo uma release já registrada")
    args = parser.parse_args()

    load_dotenv(Path(__file__).resolve().parent / ".env")
    db_url = os.environ.get("LUGORA_DB_URL")
    if not db_url:
        raise SystemExit("Defina LUGORA_DB_URL em pipelines/overture/.env (veja o .env.example).")

    started = time.time()
    decisions = merge_decisions(read_decisions(DECISIONS_FILE), parse_queue_decisions(read_spreadsheet_text(REVIEW_FILE)))
    write_decisions(DECISIONS_FILE, decisions)

    con = connect()
    attach_database(con, db_url)
    try:
        previous, has_imports = last_import(con)
        if not has_imports:
            raise SystemExit("O banco ainda não tem a carga inicial. Rode `python importar_lugares.py` antes.")
        already = query_remote(con, f"select 1 from public.overture_imports where release = {sql_text(args.release)}")
        if already and not args.forcar:
            raise SystemExit(f"A release {args.release} já foi aplicada. Use --forcar para repetir (o resultado é o mesmo).")
        if not args.completo and previous and previous >= args.release:
            raise SystemExit(f"A release {args.release} não é mais nova que a última aplicada ({previous}).")

        bbox, boundary_wkt = read_city_boundary(con)
        rules = read_category_rules(con)
        existing = read_existing(con)

        if args.completo:
            source = "snapshot"
            print(f"Baixando o snapshot da release {args.release}...")
            baixar(args.release)
            snapshot = read_snapshot(con)
            changes = changeset_from_snapshot(snapshot, existing)
        else:
            source = "changelog"
            print(f"Lendo o changelog da release {args.release} dentro do município...")
            changelog = read_changelog(con, args.release, bbox)
            added_ids, changed_ids, removed_ids = split_changes(changelog)
            print(f"Changelog: {len(added_ids)} novos, {len(changed_ids)} alterados, {len(removed_ids)} removidos")
            rows = read_release_places(con, args.release, bbox, boundary_wkt, added_ids | changed_ids)
            by_id = {row.gers_id: row for row in rows}
            # Um alterado que saiu do município some como se tivesse sido removido.
            left = [gers_id for gers_id in changed_ids if gers_id not in by_id]
            changes = ChangeSet(
                added=tuple(by_id[gers_id] for gers_id in sorted(added_ids) if gers_id in by_id),
                changed=tuple(by_id[gers_id] for gers_id in sorted(changed_ids) if gers_id in by_id),
                removed=tuple(sorted(removed_ids | set(left))),
            )

        plan = plan_changes(changes, existing, rules, decisions)
        print_plan(plan, changes, args.release, previous, source)
        if args.simular:
            print("\nSimulação: nada foi escrito.")
            return

        counts = apply_plan(con, plan)
        # Nomes parecidos entre os novos e a base vão para a mesma fila de revisão da carga inicial.
        new_ids = {p.raw.gers_id for p in plan.insert}
        others = [e.as_place() for e in existing if e.status in ("active", "pending")]
        review = [item for item in review_pairs(con, plan.insert + others, decisions) if item.gers_id_a in new_ids or item.gers_id_b in new_ids]
        write_review_file(review)
        record_import(con, args.release, previous, source, counts, removed=len(changes.removed), in_review=len(review), not_visitable=sum(1 for p in plan.insert if not p.is_visitable))

        print("\n── Gravado ──")
        print(f"Novos: {counts['added']} · alterados de fato: {counts['changed']} · mesclados: {counts['merged']} · confirmados (D6): {counts['attached']}")
        print(f"Reencontrados: {counts['reconciled']} · avisos novos: {counts['flagged']} · para revisão: {len(review)}")
        print(f"Tempo: {time.time() - started:.0f} s")
        print("Dados de lugares: Overture Maps Foundation.")
    except duckdb.Error as error:
        raise SystemExit(f"A atualização falhou: {redact_credentials(str(error), db_url)}") from None


if __name__ == "__main__":
    main()

"""Regras do arquivo de contornos dos países (Fatia 6). Os códigos vêm da release 2026-10-21.0."""

import json

import pytest

from gerar_mapa_paises import ATTRIBUTION, LICENSE, build_collection, is_disputed_area, round_polygon, round_ring, to_text

SQUARE = [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0], [0.0, 0.0]]


def polygon_json(*rings: list) -> str:
    return json.dumps({"type": "Polygon", "coordinates": list(rings)})


@pytest.mark.parametrize(
    ("code", "is_territory", "expected"),
    [
        ("XW", False, True),  # Cisjordânia
        ("XG", False, True),  # Faixa de Gaza
        ("XH", False, True),  # Colinas de Golã
        ("XK", False, False),  # Kosovo conta como país
        ("XS", True, False),  # Saba é território, não área em disputa
        ("XJ", True, False),  # Jan Mayen
        ("PR", True, False),  # Porto Rico
        ("TW", False, False),
        ("BR", False, False),
    ],
)
def test_is_disputed_area(code, is_territory, expected):
    assert is_disputed_area(code, is_territory) is expected


def test_round_ring_drops_points_that_become_the_same():
    ring = [[10.001, 20.001], [10.002, 20.002], [11.0, 20.0], [11.0, 21.0], [10.001, 20.001]]
    assert round_ring(ring, 2) == [[10.0, 20.0], [11.0, 20.0], [11.0, 21.0], [10.0, 20.0]]


def test_round_polygon_keeps_holes_that_survive():
    hole = [[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8], [0.2, 0.2]]
    tiny_hole = [[0.5, 0.5], [0.501, 0.5], [0.501, 0.501], [0.5, 0.5]]
    assert round_polygon([SQUARE, hole, tiny_hole]) == [SQUARE, hole]


def test_round_polygon_gives_tiny_countries_more_decimals():
    # Do tamanho do Vaticano: com duas casas, todos os pontos viram um só.
    vatican = [[12.4512, 41.9012], [12.4538, 41.9012], [12.4538, 41.9038], [12.4512, 41.9038], [12.4512, 41.9012]]
    assert round_polygon([vatican]) == [vatican]


def test_build_collection_groups_parts_and_drops_disputed_areas():
    collection = build_collection(
        [
            ("PT", False, polygon_json(SQUARE)),
            ("BR", False, polygon_json(SQUARE)),
            ("PT", False, polygon_json([[2.0, 2.0], [3.0, 2.0], [3.0, 3.0], [2.0, 2.0]])),
            ("XW", False, polygon_json(SQUARE)),
            ("XS", True, polygon_json(SQUARE)),
        ]
    )
    assert collection["attribution"] == ATTRIBUTION
    assert collection["license"] == LICENSE == "ODbL-1.0"
    assert [feature["properties"]["code"] for feature in collection["features"]] == ["BR", "PT", "XS"]
    portugal = collection["features"][1]["geometry"]
    assert portugal["type"] == "MultiPolygon"
    assert len(portugal["coordinates"]) == 2


def test_to_text_is_valid_geojson_with_one_country_per_line():
    collection = build_collection([("BR", False, polygon_json(SQUARE)), ("PT", False, polygon_json(SQUARE))])
    text = to_text(collection)
    assert json.loads(text) == collection
    assert sum(line.startswith('{"type":"Feature"') for line in text.splitlines()) == 2

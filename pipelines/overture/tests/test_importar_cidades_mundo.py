"""Regras de seleção das cidades do exterior. Os casos vêm da release 2026-10-21.0 do Overture."""

import csv
from dataclasses import replace

import pytest

from importar_cidades_mundo import (
    ADJUSTMENTS_FILE,
    Adjustment,
    Division,
    choose_names,
    drop_repeated,
    is_latin,
    is_listed,
    read_adjustments,
    region_name,
    select_cities,
)

LONDON = Division("london", "GB", "GB-ENG", "city", "London", "Londres", "London", "London", 120, True, 99, -0.128, 51.507)


def city(**changes) -> Division:
    return replace(LONDON, **changes)


@pytest.mark.parametrize(
    ("division", "expected"),
    [
        (city(), True),
        # Conhecida o bastante, mesmo sem página na Wikidata.
        (city(prominence=40, has_wikidata=False, languages=0), True),
        # Positano: vila pequena, mas com página.
        (city(prominence=36, settlement="village", languages=4), True),
        (city(prominence=36, settlement="village", has_wikidata=False), False),
        # Ubud e Punta Cana: o Overture não sabe a população, mas o nome existe em vários idiomas.
        (city(prominence=13, settlement="town", languages=13), True),
        (city(prominence=13, settlement="town", languages=7), False),
        (city(prominence=13, settlement="hamlet", languages=13), False),
    ],
)
def test_the_cut_keeps_known_cities_and_small_destinations(division, expected):
    assert is_listed(division) is expected


def test_only_names_people_can_read_count():
    assert is_latin("Český Krumlov")
    assert is_latin("N'Djamena")
    assert not is_latin("東京都")
    assert not is_latin("香港 Hong Kong")
    assert not is_latin("123")
    assert not is_latin(None)


def test_portuguese_name_comes_first_and_the_others_serve_the_search():
    assert choose_names(city(), None) == ("Londres", ("London",))


def test_names_in_other_alphabets_are_left_out():
    tokyo = city(name="東京都", name_pt="Tóquio", name_pt_br="Tóquio", name_en="Tokyo")
    luxor = city(name="الأقصر", name_pt=None, name_pt_br=None, name_en="Luxor")
    unreadable = city(name="الأقصر", name_pt=None, name_pt_br=None, name_en=None)

    assert choose_names(tokyo, None) == ("Tóquio", ("Tokyo",))
    assert choose_names(luxor, None) == ("Luxor", ())
    assert choose_names(unreadable, None) is None


def test_adjustment_wins_and_the_old_names_stay_searchable():
    amsterdam = city(name="Amsterdam", name_pt="Amesterdão", name_pt_br="Amsterdã", name_en="Amsterdam")

    assert choose_names(amsterdam, Adjustment("Amsterdã")) == ("Amsterdã", ("Amesterdão", "Amsterdam"))
    assert choose_names(city(name="Ubud", name_pt=None, name_pt_br=None, name_en="Ubud"), Adjustment("Ubud", ("Bali",))) == (
        "Ubud",
        ("Bali",),
    )


def test_portuguese_parish_list_is_removed_but_other_countries_keep_the_parentheses():
    evora = city(country="PT", name="Évora (São Mamede, Sé, São Pedro e Santo Antão)", name_pt=None, name_pt_br=None, name_en=None)
    frankfurt = city(country="DE", name="Frankfurt (Oder)", name_pt=None, name_pt_br=None, name_en=None)

    assert choose_names(evora, None) == ("Évora", ())
    assert choose_names(frankfurt, None) == ("Frankfurt (Oder)", ())


def test_semicolon_never_enters_a_name_because_it_separates_them_in_the_database():
    assert choose_names(city(name="Biel;Bienne", name_pt=None, name_pt_br=None, name_en=None), None) == ("Biel,Bienne", ())


def test_region_uses_the_brazilian_spelling():
    assert region_name("Flórida", "Florida", "Florida", "Florida") == "Flórida"
    assert region_name("Bavaria", "Baviera", "Bayern", "Bavaria") == "Baviera"
    assert region_name(None, None, "東京都", "Tokyo") == "Tokyo"
    assert region_name(None, None, "東京都", None) is None


def test_region_disappears_when_it_repeats_the_city_name():
    regions = {"JP-13": "Tóquio", "US-FL": "Flórida", "CN-BJ": "Beijing"}
    tokyo = city(gers_id="tokyo", country="JP", region="JP-13", name="東京都", name_pt="Tóquio")
    orlando = city(gers_id="orlando", country="US", region="US-FL", name="Orlando", name_pt="Orlando")

    beijing = city(gers_id="beijing", country="CN", region="CN-BJ", name="北京市", name_pt="Pequim", name_en="Beijing")

    states = {item.name: item.state for item in select_cities([tokyo, orlando, beijing], regions, {})}

    assert states == {"Tóquio": None, "Orlando": "Flórida", "Pequim": None}


def test_same_name_nearby_is_the_same_city_but_far_away_is_another():
    regions = {"DO-11": "La Altagracia"}
    known = city(gers_id="bavaro", country="DO", region="DO-11", name="Bávaro", name_pt=None, name_en=None, name_pt_br=None, prominence=49, longitude=-68.45, latitude=18.68)
    near = replace(known, gers_id="bavaro-2", prominence=41, longitude=-68.42)
    far = replace(known, gers_id="bavaro-3", prominence=41, latitude=19.9)

    selected = select_cities([near, far, known], regions, {})

    assert sorted(item.gers_id for item in selected) == ["bavaro", "bavaro-3"]


def test_adjusted_destination_enters_even_below_the_cut():
    oia = city(gers_id="oia", country="GR", name="Οία", name_pt=None, name_pt_br=None, name_en="Oia", settlement="village", prominence=12, languages=6)

    assert select_cities([oia], {}, {}) == []
    assert [item.name for item in select_cities([oia], {}, {"oia": Adjustment("Oia", ("Santorini",))})] == ["Oia"]


def test_drop_repeated_does_not_depend_on_the_order():
    cities = select_cities([city(), city(gers_id="other", prominence=50)], {}, {})

    assert [item.gers_id for item in drop_repeated(list(reversed(cities)))] == ["london"]


def test_adjustments_file_is_valid():
    adjustments = read_adjustments(ADJUSTMENTS_FILE)

    assert adjustments["1873b590-af8a-4462-b228-2ade232527c1"] == Adjustment("Oia", ("Santorini",))
    assert all(is_latin(item.name) and ";" not in item.name for item in adjustments.values())


def test_repeated_adjustment_is_an_error(tmp_path):
    path = tmp_path / "ajustes.csv"
    with path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file, delimiter=";")
        writer.writerows([["gers_id", "pais", "nome", "outros_nomes"], ["a", "GR", "Oia", ""], ["a", "GR", "Oia", ""]])

    with pytest.raises(ValueError, match="Cidade repetida"):
        read_adjustments(path)

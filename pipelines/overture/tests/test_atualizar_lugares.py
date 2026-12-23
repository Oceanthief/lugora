"""Atualização incremental (Fatia 10): o que entra, o que se junta, o que vira aviso e o que é ignorado."""

import pytest

from atualizar_lugares import (
    Change,
    ChangeSet,
    ExistingPlace,
    NameGrid,
    changeset_from_snapshot,
    is_relevant,
    known_ids,
    plan_changes,
    split_changes,
)
from importar_lugares import CategoryRule, Decision, RawPlace, SAME_PLACE

RULES = {
    "restaurant": CategoryRule("restaurant", "food_and_drink", True, False),
    "hospital": CategoryRule("hospital", "health", False, True),
}
LAT, LNG = -21.76, -43.35
METER_LAT = 1 / 111_000  # um metro em graus de latitude


def raw(gers_id, name, category="restaurant", lat=LAT, lng=LNG, sources=("meta",)):
    return RawPlace(gers_id, name, category, 0.6, lat, lng, "Rua A, 1", None, sources)


def existing(id, gers_id, name, lat=LAT, lng=LNG, origin="overture", status="active", merged=(), category="restaurant"):
    return ExistingPlace(id, gers_id, name, lat, lng, origin, status, tuple(merged), None, category, category)


# ─── O changelog ──────────────────────────────────────────────────────────────
def test_added_and_removed_are_always_relevant():
    assert is_relevant(Change("a", "added"))
    assert is_relevant(Change("b", "removed"))


def test_change_only_in_sources_or_websites_is_ignored():
    assert not is_relevant(Change("a", "data_changed", ("sources", "websites", "phones")))


def test_change_in_name_or_position_or_category_counts():
    assert is_relevant(Change("a", "data_changed", ("names",)))
    assert is_relevant(Change("a", "data_changed", ("geometry",)))
    assert is_relevant(Change("a", "data_changed", ("sources", "categories")))


def test_change_without_column_list_is_treated_as_relevant():
    assert is_relevant(Change("a", "data_changed", ()))


def test_unchanged_is_never_relevant():
    assert not is_relevant(Change("a", "unchanged"))


def test_split_changes_separates_the_three_groups():
    added, changed, removed = split_changes(
        [Change("n", "added"), Change("m", "data_changed", ("names",)), Change("s", "data_changed", ("sources",)), Change("r", "removed")]
    )
    assert (added, changed, removed) == ({"n"}, {"m"}, {"r"})


# ─── Lugares que a base conhece ───────────────────────────────────────────────
def test_known_ids_include_the_absorbed_ones():
    main = existing("p1", "g-main", "Viva Gula", merged=("g-old",))
    known = known_ids([main])
    assert known["g-main"] is main
    assert known["g-old"] is main


def test_snapshot_diff_finds_new_changed_and_removed():
    base = [existing("p1", "g1", "Bar A"), existing("p2", "g2", "Bar B"), existing("p3", "g3", "Bar C", status="merged")]
    changes = changeset_from_snapshot([raw("g1", "Bar A"), raw("g9", "Bar Novo")], base)
    assert [place.gers_id for place in changes.added] == ["g9"]
    assert [place.gers_id for place in changes.changed] == ["g1"]
    assert changes.removed == ("g2",)  # o mesclado não conta como removido


# ─── Novos ────────────────────────────────────────────────────────────────────
def test_new_place_enters():
    plan = plan_changes(ChangeSet(added=(raw("g-new", "Padaria Nova"),)), [existing("p1", "g1", "Bar A", lat=LAT + 0.01)], RULES)
    assert [place.raw.gers_id for place in plan.insert] == ["g-new"]
    assert plan.merge == plan.attach == []


def test_new_place_with_the_same_name_of_a_user_place_attaches_to_it():
    mine = existing("p-user", None, "Café da Esquina", origin="user", status="pending", lat=LAT + 20 * METER_LAT)
    plan = plan_changes(ChangeSet(added=(raw("g-new", "Cafe da Esquina"),)), [mine], RULES)
    assert plan.insert == []
    assert [(place.raw.gers_id, twin.id) for place, twin in plan.attach] == [("g-new", "p-user")]


def test_new_place_with_the_same_name_of_a_base_place_merges_into_it():
    old = existing("p1", "g1", "Viva Gula", lat=LAT + 30 * METER_LAT)
    plan = plan_changes(ChangeSet(added=(raw("g2", "VIVA GULA!"),)), [old], RULES)
    assert plan.insert == []
    assert [(place.raw.gers_id, twin.id) for place, twin in plan.merge] == [("g2", "p1")]


def test_same_name_far_away_is_another_branch():
    old = existing("p1", "g1", "Poleiro do Galo")
    plan = plan_changes(ChangeSet(added=(raw("g2", "Poleiro do Galo", lat=LAT + 200 * METER_LAT),)), [old], RULES)
    assert [place.raw.gers_id for place in plan.insert] == ["g2"]
    assert plan.merge == []


def test_two_new_twins_become_one_before_entering():
    plan = plan_changes(ChangeSet(added=(raw("g1", "Bar X"), raw("g2", "Bar X", lat=LAT + 5 * METER_LAT))), [], RULES)
    assert len(plan.insert) == 1
    assert set(plan.insert[0].merged_gers_ids) >= {"g1", "g2"} - {plan.insert[0].raw.gers_id}


def test_new_place_already_known_is_only_rewritten():
    plan = plan_changes(ChangeSet(added=(raw("g1", "Bar A"),)), [existing("p1", "g1", "Bar A")], RULES)
    assert plan.insert == []
    assert [place.raw.gers_id for place in plan.update] == ["g1"]


def test_a_reviewed_pair_decided_as_the_same_merges():
    decisions = [Decision("g1", "g2", SAME_PLACE)]
    plan = plan_changes(ChangeSet(added=(raw("g1", "Nave Estúdio"), raw("g2", "NAVE Studio"))), [], RULES, decisions)
    assert len(plan.insert) == 1


# ─── Removidos ────────────────────────────────────────────────────────────────
def test_removed_place_that_came_back_with_another_gers_is_reconciled():
    old = existing("p1", "g-old", "Bar Sumido")
    plan = plan_changes(ChangeSet(added=(raw("g-new", "Bar Sumido", lat=LAT + 10 * METER_LAT),), removed=("g-old",)), [old], RULES)
    assert [(place.id, twin.raw.gers_id) for place, twin in plan.reconcile] == [("p1", "g-new")]
    assert plan.insert == [] and plan.flag == []


def test_removed_active_place_becomes_an_import_flag():
    plan = plan_changes(ChangeSet(removed=("g1",)), [existing("p1", "g1", "Bar Fechado")], RULES)
    assert [place.id for place in plan.flag] == ["p1"]


def test_removed_unknown_or_merged_ids_are_ignored():
    base = [existing("p1", "g-main", "Viva Gula", merged=("g-old",)), existing("p2", "g2", "Antigo", status="merged")]
    plan = plan_changes(ChangeSet(removed=("g-old", "g2", "g-nunca-vi")), base, RULES)
    assert plan.flag == [] and plan.reconcile == []
    assert plan.ignored_removed == 3


def test_removed_closed_place_does_not_get_a_new_flag():
    plan = plan_changes(ChangeSet(removed=("g1",)), [existing("p1", "g1", "Bar Fechado", status="closed")], RULES)
    assert plan.flag == []
    assert plan.ignored_removed == 1


# ─── Alterados ────────────────────────────────────────────────────────────────
def test_changed_place_is_rewritten_only_if_known_by_its_current_gers():
    base = [existing("p1", "g1", "Bar A"), existing("p2", "g-main", "Viva Gula", merged=("g-old",))]
    plan = plan_changes(ChangeSet(changed=(raw("g1", "Bar A Novo"), raw("g-old", "Viva Gula"), raw("g-x", "Outro"))), base, RULES)
    assert [place.raw.gers_id for place in plan.update] == ["g1"]


def test_changed_place_gets_the_category_rules():
    plan = plan_changes(ChangeSet(changed=(raw("g1", "Santa Casa", category="hospital"),)), [existing("p1", "g1", "Santa Casa")], RULES)
    assert plan.update[0].is_sensitive and not plan.update[0].is_visitable


# ─── A grade de nomes ─────────────────────────────────────────────────────────
@pytest.mark.parametrize("meters, found", [(49, True), (51, False)])
def test_name_grid_respects_the_fifty_meter_limit(meters, found):
    grid = NameGrid([existing("p1", "g1", "Bar A")])
    assert bool(grid.same_name_nearby(raw("g2", "bar a", lat=LAT + meters * METER_LAT))) is found

"""Assert both migration parity and independently specified outcomes."""
import json

import pytest

from checkin_service import CheckInService

OLD = "/v1/check-ins"
NEW = "/v2/check-ins/batch"


def post(service, path, payload):
    status, body = service.request("POST", path, json.dumps(payload))
    return status, json.loads(body)


@pytest.mark.parametrize(("target", "kind", "outcome"), [
    ("elm-dealer", "dealer", "accepted"),
    ("oak-meet", "event", "accepted"),
    ("fern-hall", "venue", "accepted"),
    ("unlisted", None, "no_match"),
])
def test_single_and_batch_return_same_outcome(target, kind, outcome):
    expected = {"target": target, "kind": kind, "outcome": outcome}
    item = {"target": target}
    assert post(CheckInService(), OLD, item) == (200, expected)
    assert post(CheckInService(), NEW, {"items": [item]}) == (
        200, {"results": [{"index": 0, "status": 200, "checkIn": expected}]}
    )


def test_duplicate_parity_preserves_order_and_does_not_add_another_checkin():
    item = {"target": "fern-hall"}
    legacy, batch = CheckInService(), CheckInService()
    old = [post(legacy, OLD, item)[1] for _ in range(2)]
    status, body = post(batch, NEW, {"items": [item, item]})
    assert status == 200
    assert [row["index"] for row in body["results"]] == [0, 1]
    assert [row["checkIn"] for row in body["results"]] == old
    assert [entry["outcome"] for entry in old] == ["accepted", "duplicate"]
    assert batch.checked_in == {"fern-hall"}


def test_partial_failure_does_not_abort_later_valid_items():
    items = [{"target": "elm-dealer"}, {"target": 17}, {"target": "oak-meet"}]
    legacy, batch = CheckInService(), CheckInService()
    status, body = post(batch, NEW, {"items": items})
    assert status == 200
    rows = body["results"]
    assert [(row["index"], row["status"]) for row in rows] == [(0, 200), (1, 422), (2, 200)]
    assert rows[1]["error"] == "invalid_target"
    for row, item in zip(rows, items, strict=True):
        legacy_status, legacy_body = post(legacy, OLD, item)
        assert row["status"] == legacy_status
        assert row.get("checkIn", {"error": row.get("error")}) == legacy_body
    assert batch.checked_in == {"elm-dealer", "oak-meet"}


@pytest.mark.parametrize("body", [{}, {"items": "not an array"}, None])
def test_invalid_envelope_is_distinct_from_item_failure(body):
    assert post(CheckInService(), NEW, body) == (400, {"error": "invalid_batch"})


def test_empty_batch_is_distinct_from_valid_no_match():
    assert post(CheckInService(), NEW, {"items": []}) == (200, {"results": []})


def test_malformed_json_is_rejected_at_boundary():
    status, body = CheckInService().request("POST", NEW, "{")
    assert (status, json.loads(body)) == (400, {"error": "invalid_json"})

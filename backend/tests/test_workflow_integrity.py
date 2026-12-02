"""Backend workflow integrity tests for joint lifecycle, WPS approval, and asset checks."""

import uuid
from typing import Dict

from fastapi.testclient import TestClient


def _create_wps(
    client: TestClient,
    wps_code: str,
    *,
    is_approved: bool = True,
    is_active: bool = True,
) -> Dict:
    resp = client.post(
        "/api/v1/wps",
        json={
            "wps_code": wps_code,
            "revision": "Rev-A",
            "welding_process": "FCAW",
            "base_material": "ASTM A131 Grade AH36",
            "filler_material": "AWS A5.20 E71T-1",
            "thickness_min_mm": 8.0,
            "thickness_max_mm": 24.0,
            "is_approved": is_approved,
            "is_active": is_active,
            "parameter_limits": {
                "arc_voltage": {"unit": "V", "min": 22.0, "max": 28.0},
            },
        },
    )
    assert resp.status_code == 201
    return resp.json()


def _create_base_entities(client: TestClient, suffix: str) -> Dict[str, Dict]:
    ship = client.post(
        "/api/v1/ships",
        json={"ship_code": f"HULL-{suffix}", "name": f"Vessel {suffix}"},
    ).json()
    station = client.post(
        "/api/v1/stations",
        json={
            "station_code": f"STN-{suffix}",
            "name": f"Station {suffix}",
            "location": "Bay 1",
        },
    ).json()
    welder = client.post(
        "/api/v1/welders",
        json={"welder_code": f"WLD-{suffix}", "name": f"Welder {suffix}"},
    ).json()
    machine = client.post(
        "/api/v1/machines",
        json={
            "machine_code": f"MCH-{suffix}",
            "make": "Lincoln",
            "model": "S500",
            "machine_type": "Inverter",
        },
    ).json()
    wps = _create_wps(client, f"WPS-{suffix}", is_approved=True, is_active=True)
    return {
        "ship": ship,
        "station": station,
        "welder": welder,
        "machine": machine,
        "wps": wps,
    }


def test_unapproved_wps_rejected_when_starting_welding(client: TestClient) -> None:
    entities = _create_base_entities(client, "UNAPP")
    draft_wps = _create_wps(client, "WPS-DRAFT-01", is_approved=False, is_active=True)

    joint = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-DRAFT-01",
            "ship_id": entities["ship"]["id"],
            "wps_id": draft_wps["id"],
            "location": "Keel Seam",
        },
    ).json()

    resp = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": entities["station"]["id"],
            "welder_id": entities["welder"]["id"],
        },
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "wps_not_approved"


def test_inactive_wps_rejected_when_starting_welding(client: TestClient) -> None:
    entities = _create_base_entities(client, "INACT-WPS")
    joint = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-INACT-WPS",
            "ship_id": entities["ship"]["id"],
            "wps_id": entities["wps"]["id"],
            "location": "Hull Seam",
        },
    ).json()

    assert (
        client.patch(
            f"/api/v1/wps/{entities['wps']['id']}", json={"is_active": False}
        ).status_code
        == 200
    )

    resp = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": entities["station"]["id"],
            "welder_id": entities["welder"]["id"],
        },
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "inactive_reference"


def test_disabled_station_and_inactive_welder_rejected_on_job_start(
    client: TestClient,
) -> None:
    entities = _create_base_entities(client, "ASSET-STATE")

    # Joint pre-assigned to station and welder while both are enabled/active.
    joint = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-ASSET-01",
            "ship_id": entities["ship"]["id"],
            "wps_id": entities["wps"]["id"],
            "station_id": entities["station"]["id"],
            "welder_id": entities["welder"]["id"],
            "machine_id": entities["machine"]["id"],
            "location": "Deck Seam",
        },
    ).json()

    # Disable station after planning; starting without resending station_id must fail.
    assert (
        client.patch(
            f"/api/v1/stations/{entities['station']['id']}",
            json={"is_enabled": False},
        ).status_code
        == 200
    )
    disabled_resp = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={"status": "IN_PROGRESS"},
    )
    assert disabled_resp.status_code == 422
    assert disabled_resp.json()["error"]["code"] == "inactive_reference"

    # Re-enable station, then deactivate welder; starting must fail.
    assert (
        client.patch(
            f"/api/v1/stations/{entities['station']['id']}",
            json={"is_enabled": True},
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/welders/{entities['welder']['id']}",
            json={"is_active": False},
        ).status_code
        == 200
    )
    welder_resp = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={"status": "IN_PROGRESS"},
    )
    assert welder_resp.status_code == 422
    assert welder_resp.json()["error"]["code"] == "inactive_reference"

    # Re-activate welder, then deactivate machine; starting must fail.
    assert (
        client.patch(
            f"/api/v1/welders/{entities['welder']['id']}",
            json={"is_active": True},
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/machines/{entities['machine']['id']}",
            json={"is_active": False},
        ).status_code
        == 200
    )
    machine_resp = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={"status": "IN_PROGRESS"},
    )
    assert machine_resp.status_code == 422
    assert machine_resp.json()["error"]["code"] == "inactive_reference"


def test_assignment_mismatch_and_active_job_reassignment_rejected(
    client: TestClient,
) -> None:
    entities = _create_base_entities(client, "MISMATCH")
    other_station = client.post(
        "/api/v1/stations",
        json={"station_code": "STN-OTHER", "name": "Other Bay", "location": "Bay 2"},
    ).json()
    other_welder = client.post(
        "/api/v1/welders",
        json={"welder_code": "WLD-OTHER", "name": "Other Welder"},
    ).json()

    joint = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-MM-01",
            "ship_id": entities["ship"]["id"],
            "wps_id": entities["wps"]["id"],
            "station_id": entities["station"]["id"],
            "welder_id": entities["welder"]["id"],
            "location": "Bulkhead",
        },
    ).json()

    # Starting with mismatched station must fail.
    bad_station = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": other_station["id"],
            "welder_id": entities["welder"]["id"],
        },
    )
    assert bad_station.status_code == 422
    assert bad_station.json()["error"]["code"] == "assignment_mismatch"

    # Starting with mismatched welder must fail.
    bad_welder = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": entities["station"]["id"],
            "welder_id": other_welder["id"],
        },
    )
    assert bad_welder.status_code == 422
    assert bad_welder.json()["error"]["code"] == "assignment_mismatch"

    # Valid start transitions to IN_PROGRESS.
    started = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": entities["station"]["id"],
            "welder_id": entities["welder"]["id"],
        },
    )
    assert started.status_code == 200
    assert started.json()["status"] == "IN_PROGRESS"

    # Reassignment while IN_PROGRESS must be rejected.
    reassign_resp = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={"station_id": other_station["id"]},
    )
    assert reassign_resp.status_code == 422
    assert reassign_resp.json()["error"]["code"] == "active_job_reassignment_forbidden"


def test_invalid_transitions_and_accepted_immutability(client: TestClient) -> None:
    entities = _create_base_entities(client, "IMMUT")
    joint = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-IM-01",
            "ship_id": entities["ship"]["id"],
            "wps_id": entities["wps"]["id"],
            "location": "Stern Frame",
        },
    ).json()
    joint_id = joint["id"]

    # Invalid skip PLANNED -> WELDED
    assert (
        client.patch(f"/api/v1/joints/{joint_id}", json={"status": "WELDED"}).status_code
        == 422
    )

    # Start welding with station & welder
    assert (
        client.patch(
            f"/api/v1/joints/{joint_id}",
            json={
                "status": "IN_PROGRESS",
                "station_id": entities["station"]["id"],
                "welder_id": entities["welder"]["id"],
            },
        ).status_code
        == 200
    )

    # Invalid skip IN_PROGRESS -> AWAITING_INSPECTION
    assert (
        client.patch(
            f"/api/v1/joints/{joint_id}", json={"status": "AWAITING_INSPECTION"}
        ).status_code
        == 422
    )

    # Complete welding -> WELDED
    assert (
        client.patch(f"/api/v1/joints/{joint_id}", json={"status": "WELDED"}).status_code
        == 200
    )

    # Cannot jump directly WELDED -> ACCEPTED
    assert (
        client.patch(
            f"/api/v1/joints/{joint_id}",
            json={"status": "ACCEPTED", "accepted_by": "QA-01"},
        ).status_code
        == 422
    )

    # Move to AWAITING_INSPECTION then ACCEPTED
    assert (
        client.patch(
            f"/api/v1/joints/{joint_id}", json={"status": "AWAITING_INSPECTION"}
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/joints/{joint_id}",
            json={"status": "ACCEPTED", "accepted_by": "QA-Inspector-09"},
        ).status_code
        == 200
    )

    # Once ACCEPTED, any modification attempt must be rejected.
    modify_notes = client.patch(
        f"/api/v1/joints/{joint_id}",
        json={"notes": "Tampered note after acceptance"},
    )
    assert modify_notes.status_code == 422
    assert modify_notes.json()["error"]["code"] == "immutable_joint"

    modify_status = client.patch(
        f"/api/v1/joints/{joint_id}",
        json={"status": "IN_PROGRESS"},
    )
    assert modify_status.status_code == 422
    assert modify_status.json()["error"]["code"] == "immutable_joint"


def test_missing_station_or_welder_rejected_on_job_start(client: TestClient) -> None:
    entities = _create_base_entities(client, "MISSING")
    joint = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-MISS-01",
            "ship_id": entities["ship"]["id"],
            "wps_id": entities["wps"]["id"],
            "location": "Main Deck",
        },
    ).json()

    # Neither station_id nor welder_id assigned.
    missing_both = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={"status": "IN_PROGRESS"},
    )
    assert missing_both.status_code == 422
    assert missing_both.json()["error"]["code"] == "assignment_required"

    # Welder provided without station_id.
    missing_station = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={"status": "IN_PROGRESS", "welder_id": entities["welder"]["id"]},
    )
    assert missing_station.status_code == 422
    assert missing_station.json()["error"]["code"] == "assignment_required"

    # Station provided without welder_id.
    missing_welder = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={"status": "IN_PROGRESS", "station_id": entities["station"]["id"]},
    )
    assert missing_welder.status_code == 422
    assert missing_welder.json()["error"]["code"] == "assignment_required"

    # Explicit null station_id with valid welder_id.
    explicit_null = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": None,
            "welder_id": entities["welder"]["id"],
        },
    )
    assert explicit_null.status_code == 422
    assert explicit_null.json()["error"]["code"] == "assignment_required"

    # Providing both valid station and welder (machine optional) starts job cleanly.
    started = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": entities["station"]["id"],
            "welder_id": entities["welder"]["id"],
        },
    )
    assert started.status_code == 200
    body = started.json()
    assert body["status"] == "IN_PROGRESS"
    assert body["station_id"] == entities["station"]["id"]
    assert body["welder_id"] == entities["welder"]["id"]
    assert body["machine_id"] is None


def test_invalid_station_or_welder_id_rejected_on_job_start(client: TestClient) -> None:
    entities = _create_base_entities(client, "BADID")
    joint = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-BADID-01",
            "ship_id": entities["ship"]["id"],
            "wps_id": entities["wps"]["id"],
            "location": "Transverse Bulkhead",
        },
    ).json()

    bad_station = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": str(uuid.uuid4()),
            "welder_id": entities["welder"]["id"],
        },
    )
    assert bad_station.status_code == 422
    assert bad_station.json()["error"]["code"] == "invalid_reference"

    bad_welder = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": entities["station"]["id"],
            "welder_id": str(uuid.uuid4()),
        },
    )
    assert bad_welder.status_code == 422
    assert bad_welder.json()["error"]["code"] == "invalid_reference"

    # Inline disabled station and inactive welder passed on job start are also rejected.
    disabled_station = client.post(
        "/api/v1/stations",
        json={
            "station_code": "STN-INLINE-OFF",
            "name": "Disabled Inline Bay",
            "location": "Bay 4",
            "is_enabled": False,
        },
    ).json()
    inactive_welder = client.post(
        "/api/v1/welders",
        json={"welder_code": "WLD-INLINE-OFF", "name": "Inactive Welder", "is_active": False},
    ).json()

    inline_disabled_stn = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": disabled_station["id"],
            "welder_id": entities["welder"]["id"],
        },
    )
    assert inline_disabled_stn.status_code == 422
    assert inline_disabled_stn.json()["error"]["code"] == "inactive_reference"

    inline_inactive_wld = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={
            "status": "IN_PROGRESS",
            "station_id": entities["station"]["id"],
            "welder_id": inactive_welder["id"],
        },
    )
    assert inline_inactive_wld.status_code == 422
    assert inline_inactive_wld.json()["error"]["code"] == "inactive_reference"


def test_non_active_ship_and_rework_lifecycle_transitions(client: TestClient) -> None:
    entities = _create_base_entities(client, "SHIP-RW")
    planned_ship = client.post(
        "/api/v1/ships",
        json={"ship_code": "HULL-PLAN", "name": "Planned Vessel", "status": "PLANNED"},
    ).json()

    joint = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-SHIP-01",
            "ship_id": planned_ship["id"],
            "wps_id": entities["wps"]["id"],
            "station_id": entities["station"]["id"],
            "welder_id": entities["welder"]["id"],
            "location": "Frame 12",
        },
    ).json()

    # Cannot start welding while ship is still PLANNED.
    planned_start = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={"status": "IN_PROGRESS"},
    )
    assert planned_start.status_code == 422
    assert planned_start.json()["error"]["code"] == "inactive_reference"

    # Activate ship -> welding starts cleanly.
    assert (
        client.patch(
            f"/api/v1/ships/{planned_ship['id']}", json={"status": "ACTIVE"}
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/joints/{joint['id']}", json={"status": "IN_PROGRESS"}
        ).status_code
        == 200
    )

    # Pause back to PLANNED, complete welding, move to REWORK_REQUIRED, and restart with valid assignments.
    assert (
        client.patch(f"/api/v1/joints/{joint['id']}", json={"status": "PLANNED"}).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/joints/{joint['id']}", json={"status": "IN_PROGRESS"}
        ).status_code
        == 200
    )
    assert (
        client.patch(f"/api/v1/joints/{joint['id']}", json={"status": "WELDED"}).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/joints/{joint['id']}", json={"status": "REWORK_REQUIRED"}
        ).status_code
        == 200
    )
    # Mark ship COMPLETED -> rework restart must fail when ship is not ACTIVE.
    assert (
        client.patch(
            f"/api/v1/ships/{planned_ship['id']}", json={"status": "COMPLETED"}
        ).status_code
        == 200
    )
    completed_ship_start = client.patch(
        f"/api/v1/joints/{joint['id']}",
        json={"status": "IN_PROGRESS"},
    )
    assert completed_ship_start.status_code == 422
    assert completed_ship_start.json()["error"]["code"] == "inactive_reference"

    # Reactivate ship -> rework restart -> WELDED -> AWAITING_INSPECTION -> REJECTED (locked).
    assert (
        client.patch(
            f"/api/v1/ships/{planned_ship['id']}", json={"status": "ACTIVE"}
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/joints/{joint['id']}", json={"status": "IN_PROGRESS"}
        ).status_code
        == 200
    )
    assert (
        client.patch(f"/api/v1/joints/{joint['id']}", json={"status": "WELDED"}).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/joints/{joint['id']}", json={"status": "AWAITING_INSPECTION"}
        ).status_code
        == 200
    )
    assert (
        client.patch(f"/api/v1/joints/{joint['id']}", json={"status": "REJECTED"}).status_code
        == 200
    )
    rejected_edit = client.patch(
        f"/api/v1/joints/{joint['id']}", json={"notes": "Cannot edit rejected"}
    )
    assert rejected_edit.status_code == 422
    assert rejected_edit.json()["error"]["code"] == "immutable_joint"

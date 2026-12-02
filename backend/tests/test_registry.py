"""Tests for core registry REST APIs, validation rules, and traceability constraints."""

import uuid

from fastapi.testclient import TestClient


def _sample_wps_payload(wps_code: str = "WPS-FCAW-001") -> dict:
    return {
        "wps_code": wps_code,
        "revision": "Rev-A",
        "welding_process": "FCAW",
        "base_material": "ASTM A131 Grade AH36",
        "filler_material": "AWS A5.20 E71T-1",
        "thickness_min_mm": 8.0,
        "thickness_max_mm": 25.0,
        "is_approved": True,
        "parameter_limits": {
            "arc_voltage": {"unit": "V", "min": 22.0, "max": 28.0},
            "welding_current": {"unit": "A", "min": 160.0, "max": 240.0},
            "gas_flow": {"unit": "L/min", "min": 14.0, "max": 22.0},
        },
    }


def test_create_and_retrieve_ship(client: TestClient) -> None:
    create_resp = client.post(
        "/api/v1/ships",
        json={
            "ship_code": "HULL-101",
            "name": "Coastal Patrol Vessel 101",
            "project_description": "Double-hull block assembly project",
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    assert created["ship_code"] == "HULL-101"
    assert created["status"] == "ACTIVE"

    get_resp = client.get(f"/api/v1/ships/{created['id']}")
    assert get_resp.status_code == 200
    assert get_resp.json()["name"] == "Coastal Patrol Vessel 101"

    patch_resp = client.patch(
        f"/api/v1/ships/{created['id']}",
        json={"status": "ARCHIVED"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "ARCHIVED"


def test_station_registration_leaves_last_seen_null(client: TestClient) -> None:
    resp = client.post(
        "/api/v1/stations",
        json={
            "station_code": "STN-BAY1-01",
            "name": "Bay 1 Gantry Station",
            "location": "Dry Dock Bay 1",
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["station_code"] == "STN-BAY1-01"
    assert data["is_enabled"] is True
    assert data["last_seen_at"] is None


def test_welder_and_machine_registration(client: TestClient) -> None:
    welder_resp = client.post(
        "/api/v1/welders",
        json={
            "welder_code": "WLD-042",
            "name": "A. Nair",
            "qualification_reference": "ISO-9606-1-136-P-BW",
            "qualification_details": "3G/4G FCAW structural steel",
        },
    )
    assert welder_resp.status_code == 201
    assert welder_resp.json()["is_active"] is True

    machine_resp = client.post(
        "/api/v1/machines",
        json={
            "machine_code": "MCH-LINC-07",
            "make": "Lincoln Electric",
            "model": "Power Wave S500",
            "machine_type": "Multi-Process Inverter",
            "calibration_certificate": "CAL-2026-0091",
        },
    )
    assert machine_resp.status_code == 201
    assert machine_resp.json()["machine_code"] == "MCH-LINC-07"


def test_wps_creation_and_parameter_validation(client: TestClient) -> None:
    valid_resp = client.post("/api/v1/wps", json=_sample_wps_payload())
    assert valid_resp.status_code == 201
    wps_id = valid_resp.json()["id"]
    assert valid_resp.json()["parameter_limits"]["arc_voltage"]["unit"] == "V"

    bad_thickness = _sample_wps_payload("WPS-BAD-THK")
    bad_thickness["thickness_min_mm"] = 20.0
    bad_thickness["thickness_max_mm"] = 10.0
    assert client.post("/api/v1/wps", json=bad_thickness).status_code == 422

    bad_param = _sample_wps_payload("WPS-BAD-PARAM")
    bad_param["parameter_limits"]["arc_voltage"] = {"unit": "V", "min": 30.0, "max": 20.0}
    assert client.post("/api/v1/wps", json=bad_param).status_code == 422

    empty_params = _sample_wps_payload("WPS-EMPTY-PARAM")
    empty_params["parameter_limits"] = {}
    assert client.post("/api/v1/wps", json=empty_params).status_code == 422

    bad_patch = client.patch(f"/api/v1/wps/{wps_id}", json={"thickness_max_mm": 2.0})
    assert bad_patch.status_code == 422


def test_duplicate_codes_return_409(client: TestClient) -> None:
    assert (
        client.post(
            "/api/v1/ships",
            json={"ship_code": "SHIP-DUP", "name": "Ship One"},
        ).status_code
        == 201
    )
    dup_ship = client.post(
        "/api/v1/ships",
        json={"ship_code": "SHIP-DUP", "name": "Ship Two"},
    )
    assert dup_ship.status_code == 409
    assert dup_ship.json()["error"]["code"] == "duplicate_code"

    assert (
        client.post(
            "/api/v1/stations",
            json={"station_code": "STN-DUP", "name": "S1", "location": "Bay 1"},
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/v1/stations",
            json={"station_code": "STN-DUP", "name": "S2", "location": "Bay 2"},
        ).status_code
        == 409
    )

    assert client.post("/api/v1/wps", json=_sample_wps_payload("WPS-DUP")).status_code == 201
    assert client.post("/api/v1/wps", json=_sample_wps_payload("WPS-DUP")).status_code == 409


def test_joint_creation_ship_uniqueness_and_invalid_foreign_keys(client: TestClient) -> None:
    ship1 = client.post(
        "/api/v1/ships", json={"ship_code": "HULL-A", "name": "Hull A"}
    ).json()
    ship2 = client.post(
        "/api/v1/ships", json={"ship_code": "HULL-B", "name": "Hull B"}
    ).json()
    wps = client.post("/api/v1/wps", json=_sample_wps_payload("WPS-J1")).json()
    station = client.post(
        "/api/v1/stations",
        json={"station_code": "STN-J1", "name": "Station J1", "location": "Bay A"},
    ).json()
    welder = client.post(
        "/api/v1/welders", json={"welder_code": "WLD-J1", "name": "Welder J1"}
    ).json()
    machine = client.post(
        "/api/v1/machines",
        json={
            "machine_code": "MCH-J1",
            "make": "Miller",
            "model": "XMT 450",
            "machine_type": "CV/CC",
        },
    ).json()

    joint_resp = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "BLK01-J001",
            "ship_id": ship1["id"],
            "wps_id": wps["id"],
            "station_id": station["id"],
            "welder_id": welder["id"],
            "machine_id": machine["id"],
            "location": "Block 01 Keel Seam",
        },
    )
    assert joint_resp.status_code == 201
    joint = joint_resp.json()
    assert joint["status"] == "PLANNED"
    assert joint["ship_id"] == ship1["id"]

    # Duplicate joint_code within the same ship must fail with 409.
    dup_same_ship = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "BLK01-J001",
            "ship_id": ship1["id"],
            "wps_id": wps["id"],
            "location": "Duplicate Seam",
        },
    )
    assert dup_same_ship.status_code == 409

    # Same joint_code on a different ship is allowed.
    same_code_other_ship = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "BLK01-J001",
            "ship_id": ship2["id"],
            "wps_id": wps["id"],
            "location": "Hull B Keel Seam",
        },
    )
    assert same_code_other_ship.status_code == 201

    # Invalid foreign keys must fail cleanly with 422.
    missing_ship = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "BLK01-BAD-SHIP",
            "ship_id": str(uuid.uuid4()),
            "wps_id": wps["id"],
            "location": "Nowhere",
        },
    )
    assert missing_ship.status_code == 422
    assert missing_ship.json()["error"]["code"] == "invalid_reference"

    missing_machine = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "BLK01-BAD-MCH",
            "ship_id": ship1["id"],
            "wps_id": wps["id"],
            "machine_id": str(uuid.uuid4()),
            "location": "Block 01",
        },
    )
    assert missing_machine.status_code == 422
    assert missing_machine.json()["error"]["code"] == "invalid_reference"


def test_joint_lifecycle_status_validation_and_inspector_acceptance(
    client: TestClient,
) -> None:
    ship = client.post(
        "/api/v1/ships", json={"ship_code": "HULL-LC", "name": "Hull LC"}
    ).json()
    wps = client.post("/api/v1/wps", json=_sample_wps_payload("WPS-LC")).json()
    station = client.post(
        "/api/v1/stations",
        json={"station_code": "STN-LC", "name": "Station LC", "location": "Deck Bay"},
    ).json()
    welder = client.post(
        "/api/v1/welders",
        json={"welder_code": "WLD-LC", "name": "Welder LC"},
    ).json()

    # Cannot create a joint directly in ACCEPTED state.
    bad_init = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "LC-001",
            "ship_id": ship["id"],
            "wps_id": wps["id"],
            "location": "Deck 2",
            "status": "ACCEPTED",
        },
    )
    assert bad_init.status_code == 422

    joint = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "LC-001",
            "ship_id": ship["id"],
            "wps_id": wps["id"],
            "station_id": station["id"],
            "welder_id": welder["id"],
            "location": "Deck 2",
        },
    ).json()
    joint_id = joint["id"]

    # Cannot jump directly from PLANNED to ACCEPTED.
    skip_resp = client.patch(
        f"/api/v1/joints/{joint_id}",
        json={"status": "ACCEPTED", "accepted_by": "Inspector-01"},
    )
    assert skip_resp.status_code == 422
    assert skip_resp.json()["error"]["code"] == "invalid_status_transition"

    assert (
        client.patch(f"/api/v1/joints/{joint_id}", json={"status": "IN_PROGRESS"}).status_code
        == 200
    )
    assert (
        client.patch(f"/api/v1/joints/{joint_id}", json={"status": "WELDED"}).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/joints/{joint_id}", json={"status": "AWAITING_INSPECTION"}
        ).status_code
        == 200
    )

    # Final acceptance requires explicit inspector identity.
    no_inspector = client.patch(
        f"/api/v1/joints/{joint_id}",
        json={"status": "ACCEPTED"},
    )
    assert no_inspector.status_code == 422
    assert no_inspector.json()["error"]["code"] == "inspector_required"

    accepted = client.patch(
        f"/api/v1/joints/{joint_id}",
        json={"status": "ACCEPTED", "accepted_by": "QA-Inspector-04"},
    )
    assert accepted.status_code == 200
    body = accepted.json()
    assert body["status"] == "ACCEPTED"
    assert body["accepted_by"] == "QA-Inspector-04"
    assert body["accepted_at"] is not None


def test_pagination_across_registry_lists(client: TestClient) -> None:
    for idx in range(5):
        resp = client.post(
            "/api/v1/ships",
            json={"ship_code": f"PAGE-{idx:02d}", "name": f"Vessel {idx}"},
        )
        assert resp.status_code == 201

    page1 = client.get("/api/v1/ships?limit=2&offset=0")
    assert page1.status_code == 200
    data1 = page1.json()
    assert data1["total"] == 5
    assert data1["limit"] == 2
    assert data1["offset"] == 0
    assert len(data1["items"]) == 2

    page3 = client.get("/api/v1/ships?limit=2&offset=4")
    assert page3.status_code == 200
    data3 = page3.json()
    assert data3["total"] == 5
    assert len(data3["items"]) == 1


def test_inactive_or_archived_references_are_rejected(client: TestClient) -> None:
    archived_ship = client.post(
        "/api/v1/ships",
        json={"ship_code": "HULL-ARC", "name": "Archived Hull", "status": "ARCHIVED"},
    ).json()
    wps = client.post("/api/v1/wps", json=_sample_wps_payload("WPS-INA")).json()
    active_ship = client.post(
        "/api/v1/ships", json={"ship_code": "HULL-OK", "name": "Active Hull"}
    ).json()
    disabled_station = client.post(
        "/api/v1/stations",
        json={
            "station_code": "STN-OFF",
            "name": "Disabled Bay",
            "location": "Bay 9",
            "is_enabled": False,
        },
    ).json()

    arc_resp = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-ARC",
            "ship_id": archived_ship["id"],
            "wps_id": wps["id"],
            "location": "Bow",
        },
    )
    assert arc_resp.status_code == 422
    assert arc_resp.json()["error"]["code"] == "inactive_reference"

    dis_resp = client.post(
        "/api/v1/joints",
        json={
            "joint_code": "J-DIS",
            "ship_id": active_ship["id"],
            "wps_id": wps["id"],
            "station_id": disabled_station["id"],
            "location": "Stern",
        },
    )
    assert dis_resp.status_code == 422
    assert dis_resp.json()["error"]["code"] == "inactive_reference"

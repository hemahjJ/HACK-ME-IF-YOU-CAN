"""Comprehensive backend unit, integration, security, and lab lifecycle tests."""

from datetime import datetime, timedelta, timezone
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.core.deps import reset_rate_limits
from app.main import app
from app.models.lab import LabSession
from app.seed import seed_database
from app.services.lab_lifecycle import reconcile_expired_sessions

TEST_DB_URL = "sqlite:///./test_hackme.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False}, future=True)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_clean_db():
    reset_rate_limits()
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestingSessionLocal() as db:
        seed_database(db)
    yield


client = TestClient(app)


def _register_and_token(email: str, handle: str) -> str:
    res = client.post(
        "/v1/auth/register",
        json={
            "email": email,
            "handle": handle,
            "display_name": handle.title(),
            "password": "StrongPassword!123",
        },
    )
    assert res.status_code == 201, res.text
    return res.json()["access_token"]


def _login_token(email: str, password: str) -> str:
    res = client.post("/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_health_and_catalog_seeded():
    assert client.get("/health").status_code == 200
    assert client.get("/ready").status_code == 200

    paths = client.get("/v1/paths").json()
    assert len(paths) == 3

    rooms = client.get("/v1/rooms").json()
    assert len(rooms) == 9


def test_no_answer_leakage_in_room_payload():
    res = client.get("/v1/rooms/linux-starter")
    assert res.status_code == 200
    raw = res.text
    assert "HMIYC{linux_basics_verified}" not in raw
    assert "answer_hash" not in raw
    assert "expected_answer" not in raw


def test_learning_journey_hints_xp_and_badges():
    token = _register_and_token("learner1@example.com", "learner1")
    headers = {"Authorization": f"Bearer {token}"}

    # Enroll in cyber-fundamentals
    path = client.get("/v1/paths/cyber-fundamentals").json()
    enr = client.post("/v1/enrollments", json={"path_id": path["id"]}, headers=headers)
    assert enr.status_code == 201

    # Open linux-starter room
    room = client.get("/v1/rooms/linux-starter", headers=headers).json()
    q1 = room["tasks"][0]["questions"][0]
    hint1 = q1["hints"][0]
    assert hint1["content"] is None  # Locked initially

    # Submit correct answer to Task 1 (whoami -> analyst)
    sub = client.post(
        "/v1/submissions",
        json={"question_id": q1["id"], "answer": "  ANALYST  "},
        headers=headers,
    )
    assert sub.status_code == 200
    data = sub.json()
    assert data["status"] == "correct"
    assert data["task_completed"] is True
    assert data["xp_awarded"] == 25
    assert "First Flag" in data["newly_awarded_badges"]
    assert "expected_answer" not in sub.text

    # Unlock hint on Task 2 (deducts 5 XP)
    q2 = room["tasks"][1]["questions"][0]
    hint2 = q2["hints"][0]
    unlock = client.post(f"/v1/hints/{hint2['id']}/unlock", headers=headers)
    assert unlock.status_code == 200
    assert unlock.json()["xp_deducted"] == 5
    assert unlock.json()["total_xp"] == 20

    # Progress check
    prog = client.get("/v1/progress/me", headers=headers).json()
    assert prog["total_xp"] == 20
    assert prog["completed_tasks"] == 1
    assert prog["current_streak"] >= 1


def test_submission_rate_limit():
    token = _register_and_token("ratelimit@example.com", "ratelimit_user")
    headers = {"Authorization": f"Bearer {token}"}
    room = client.get("/v1/rooms/packet-detective", headers=headers).json()
    q_id = room["tasks"][0]["questions"][0]["id"]

    statuses = []
    for _ in range(13):
        r = client.post("/v1/submissions", json={"question_id": q_id, "answer": "999"}, headers=headers)
        statuses.append(r.status_code)
    assert 429 in statuses


def test_lab_lifecycle_idor_and_reconciler():
    token_a = _register_and_token("usera@example.com", "user_a")
    token_b = _register_and_token("userb@example.com", "user_b")
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    room = client.get("/v1/rooms/linux-starter").json()
    create_res = client.post("/v1/lab-sessions", json={"room_id": room["id"]}, headers=headers_a)
    assert create_res.status_code == 201
    session = create_res.json()
    assert session["state"] == "ACTIVE"
    sid = session["id"]

    # Execute Stage A simulated command
    exec_res = client.post(
        f"/v1/lab-sessions/{sid}/execute",
        json={"command": "cat /home/analyst/evidence/.mission_flag"},
        headers=headers_a,
    )
    assert exec_res.status_code == 200
    assert "HMIYC{linux_basics_verified}" in exec_res.json()["stdout"]

    # IDOR check: User B must get 403 on read, execute, and stop
    assert client.get(f"/v1/lab-sessions/{sid}", headers=headers_b).status_code == 403
    assert client.post(
        f"/v1/lab-sessions/{sid}/execute", json={"command": "whoami"}, headers=headers_b
    ).status_code == 403
    assert client.post(f"/v1/lab-sessions/{sid}/stop", headers=headers_b).status_code == 403

    # Quota check: User A cannot start a second concurrent room on free tier
    room2 = client.get("/v1/rooms/log-hunter").json()
    quota_res = client.post("/v1/lab-sessions", json={"room_id": room2["id"]}, headers=headers_a)
    assert quota_res.status_code == 429

    # Stop session
    stop_res = client.post(f"/v1/lab-sessions/{sid}/stop", headers=headers_a)
    assert stop_res.status_code == 200
    assert stop_res.json()["state"] == "DESTROYED"

    # Reconciler test on expired session
    s2 = client.post("/v1/lab-sessions", json={"room_id": room2["id"]}, headers=headers_a).json()
    with TestingSessionLocal() as db:
        row = db.get(LabSession, s2["id"])
        row.expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
        db.commit()
        cleaned = reconcile_expired_sessions(db)
        assert cleaned == 1
        db.refresh(row)
        assert row.state == "DESTROYED"


def test_rbac_admin_protection():
    learner_token = _register_and_token("normal@example.com", "normal_learner")
    assert client.get("/v1/admin/overview", headers={"Authorization": f"Bearer {learner_token}"}).status_code == 403
    assert client.get("/v1/admin/audit", headers={"Authorization": f"Bearer {learner_token}"}).status_code == 403

    admin_token = _login_token("admin@hackme.example", "AdminPass!2026")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    assert client.get("/v1/admin/overview", headers=admin_headers).status_code == 200

    draft = client.post(
        "/v1/admin/rooms",
        json={
            "slug": "custom-draft-room",
            "title": "Custom Draft Room",
            "summary": "A draft room created via admin API for testing.",
            "difficulty": "beginner",
            "estimated_minutes": 20,
        },
        headers=admin_headers,
    )
    assert draft.status_code == 201
    room_id = draft.json()["id"]
    pub = client.post(f"/v1/admin/rooms/{room_id}/publish", headers=admin_headers)
    assert pub.status_code == 200
    assert pub.json()["release_state"] == "published"

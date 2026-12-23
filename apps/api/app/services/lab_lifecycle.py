"""Lab lifecycle state machine, quota enforcement, and orphan cleanup reconciler."""

import secrets
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_token
from app.models.lab import LabProfile, LabSession
from app.models.learning import Room
from app.models.user import Profile
from app.services.audit import record_audit_event

ACTIVE_STATES = {"REQUESTED", "AUTHORIZED", "QUEUED", "PROVISIONING", "READY", "ACTIVE"}
TERMINAL_STATES = {"REJECTED", "FAILED", "DESTROYED"}

VALID_TRANSITIONS: dict[str, set[str]] = {
    "REQUESTED": {"AUTHORIZED", "REJECTED"},
    "AUTHORIZED": {"QUEUED", "REJECTED"},
    "QUEUED": {"PROVISIONING", "FAILED"},
    "PROVISIONING": {"READY", "FAILED"},
    "READY": {"ACTIVE", "STOP_REQUESTED", "EXPIRED"},
    "ACTIVE": {"STOP_REQUESTED", "EXPIRED"},
    "STOP_REQUESTED": {"CLEANING"},
    "EXPIRED": {"CLEANING"},
    "CLEANING": {"DESTROYED", "FAILED"},
}


def transition_state(session: LabSession, target_state: str) -> None:
    """Enforce strict state machine transitions."""
    allowed = VALID_TRANSITIONS.get(session.state, set())
    if target_state not in allowed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Invalid lab state transition from {session.state} to {target_state}.",
        )
    session.state = target_state


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def check_and_expire_if_needed(db: Session, session: LabSession) -> bool:
    """If session passed expires_at, transition to EXPIRED -> CLEANING -> DESTROYED."""
    now = datetime.now(timezone.utc)
    if session.state in {"READY", "ACTIVE"} and now >= _ensure_utc(session.expires_at):
        transition_state(session, "EXPIRED")
        transition_state(session, "CLEANING")
        session.gateway_token_hash = None
        session.cleanup_state = "completed"
        session.stopped_at = now
        transition_state(session, "DESTROYED")
        record_audit_event(
            db,
            actor_id=session.user_id,
            action="lab.expired_cleanup",
            object_ref=f"lab_session:{session.id}",
        )
        db.commit()
        return True
    return False


def create_lab_session(
    db: Session, user: Profile, room: Room, correlation_id: str = "system"
) -> LabSession:
    """Create and provision a lab session following the Blueprint state machine & quotas."""
    if not room.lab_profile_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This room does not require a lab environment.",
        )

    profile = db.get(LabProfile, room.lab_profile_id)
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab profile not found.")

    # Reap any expired active sessions for this user first
    user_active = db.scalars(
        select(LabSession).where(
            LabSession.user_id == user.id, LabSession.state.in_(ACTIVE_STATES)
        )
    ).all()
    still_active: list[LabSession] = []
    for s in user_active:
        if not check_and_expire_if_needed(db, s):
            still_active.append(s)

    max_concurrent = 1 if user.tier == "free" else 3
    if len(still_active) >= max_concurrent:
        # Return existing session if it's for the exact same room to prevent duplicates cleanly,
        # otherwise enforce quota rejection
        for s in still_active:
            if s.room_id == room.id:
                return s
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Concurrent lab quota exceeded (max {max_concurrent} active session for {user.tier} tier).",
        )

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=profile.session_ttl_minutes)
    raw_gateway_token = secrets.token_urlsafe(24)

    session = LabSession(
        user_id=user.id,
        room_id=room.id,
        lab_profile_id=profile.id,
        state="REQUESTED",
        adapter_type=profile.isolation_tier,
        gateway_token_hash=hash_token(raw_gateway_token),
        cleanup_state="pending",
        started_at=now,
        expires_at=expires_at,
        last_activity_at=now,
    )
    db.add(session)
    db.flush()

    # Deterministic Stage A lifecycle progression
    transition_state(session, "AUTHORIZED")
    transition_state(session, "QUEUED")
    transition_state(session, "PROVISIONING")
    session.workload_ref = f"sim-{session.id[:8]}"
    transition_state(session, "READY")
    transition_state(session, "ACTIVE")

    record_audit_event(
        db,
        actor_id=user.id,
        action="lab.started",
        object_ref=f"lab_session:{session.id}",
        correlation_id=correlation_id,
        metadata={"room_slug": room.slug, "adapter_type": profile.isolation_tier},
    )
    db.commit()
    db.refresh(session)
    return session


def stop_lab_session(
    db: Session, session: LabSession, actor_id: str, reason: str = "user_stop", correlation_id: str = "system"
) -> LabSession:
    """Stop an active lab session and clean up credentials/workload."""
    if session.state in TERMINAL_STATES:
        return session

    if session.state in {"READY", "ACTIVE"}:
        transition_state(session, "STOP_REQUESTED")
    if session.state == "STOP_REQUESTED":
        transition_state(session, "CLEANING")

    session.gateway_token_hash = None
    session.cleanup_state = "completed"
    session.stopped_at = datetime.now(timezone.utc)
    if session.state == "CLEANING":
        transition_state(session, "DESTROYED")

    record_audit_event(
        db,
        actor_id=actor_id,
        action=f"lab.{reason}",
        object_ref=f"lab_session:{session.id}",
        correlation_id=correlation_id,
    )
    db.commit()
    db.refresh(session)
    return session


def reconcile_expired_sessions(db: Session) -> int:
    """Periodic reconciler that cleans up expired or orphaned sessions."""
    now = datetime.now(timezone.utc)
    stale = db.scalars(
        select(LabSession).where(
            LabSession.state.in_(ACTIVE_STATES),
            LabSession.expires_at <= now,
        )
    ).all()
    cleaned = 0
    for s in stale:
        if check_and_expire_if_needed(db, s):
            cleaned += 1
    return cleaned

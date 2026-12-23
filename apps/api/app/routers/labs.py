"""Lab session lifecycle and Stage A simulated execution endpoints."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.core.deps import check_rate_limit, get_correlation_id, get_current_user
from app.models.lab import LabSession
from app.models.learning import Room
from app.models.user import Profile
from app.schemas.lab import (
    LabExecuteRequest,
    LabExecuteResponse,
    LabSessionCreate,
    LabSessionOut,
)
from app.services.lab_lifecycle import (
    check_and_expire_if_needed,
    create_lab_session,
    stop_lab_session,
)
from app.services.lab_simulator import execute_simulated_command

router = APIRouter(prefix="/v1/lab-sessions", tags=["labs"])


def _to_session_out(session: LabSession, room_slug: str) -> LabSessionOut:
    now = datetime.now(timezone.utc)
    exp = session.expires_at if session.expires_at.tzinfo else session.expires_at.replace(tzinfo=timezone.utc)
    remaining = max(0, int((exp - now).total_seconds())) if session.state in {"READY", "ACTIVE"} else 0
    return LabSessionOut(
        id=session.id,
        room_id=session.room_id,
        room_slug=room_slug,
        state=session.state,
        adapter_type=session.adapter_type,
        cleanup_state=session.cleanup_state,
        started_at=session.started_at,
        expires_at=session.expires_at,
        time_remaining_seconds=remaining,
        stopped_at=session.stopped_at,
    )


def _get_owned_session(db: Session, session_id: str, user: Profile) -> LabSession:
    session = db.scalar(
        select(LabSession).where(LabSession.id == session_id).options(selectinload(LabSession.room))
    )
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab session not found.")
    if session.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this lab session.")
    return session


@router.post("", response_model=LabSessionOut, status_code=status.HTTP_201_CREATED)
def request_lab_session(
    payload: LabSessionCreate,
    request: Request,
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    check_rate_limit(f"lab_create:{current_user.id}", max_requests=10, window_seconds=60)
    room = db.scalar(select(Room).where(Room.id == payload.room_id, Room.release_state == "published"))
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found.")
    session = create_lab_session(db, current_user, room, correlation_id=get_correlation_id(request))
    return _to_session_out(session, room.slug)


@router.get("/{session_id}", response_model=LabSessionOut)
def get_lab_session(
    session_id: str,
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user)
    check_and_expire_if_needed(db, session)
    return _to_session_out(session, session.room.slug)


@router.post("/{session_id}/execute", response_model=LabExecuteResponse)
def execute_in_lab(
    session_id: str,
    payload: LabExecuteRequest,
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    check_rate_limit(f"lab_exec:{current_user.id}", max_requests=30, window_seconds=60)
    session = _get_owned_session(db, session_id, current_user)
    if check_and_expire_if_needed(db, session) or session.state != "ACTIVE":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Lab session is not active.")

    session.last_activity_at = datetime.now(timezone.utc)
    db.commit()

    stdout, exit_code = execute_simulated_command(session.room.slug, payload.command)
    now = datetime.now(timezone.utc)
    exp = session.expires_at if session.expires_at.tzinfo else session.expires_at.replace(tzinfo=timezone.utc)
    remaining = max(0, int((exp - now).total_seconds()))
    return LabExecuteResponse(
        session_id=session.id,
        command=payload.command,
        stdout=stdout,
        exit_code=exit_code,
        time_remaining_seconds=remaining,
    )


@router.post("/{session_id}/stop", response_model=LabSessionOut)
def stop_own_lab_session(
    session_id: str,
    request: Request,
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user)
    stopped = stop_lab_session(
        db, session, actor_id=current_user.id, reason="stopped", correlation_id=get_correlation_id(request)
    )
    return _to_session_out(stopped, session.room.slug)

"""Admin and Content Operations endpoints (strictly RBAC protected)."""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_correlation_id, require_roles
from app.models.lab import AuditEvent, LabSession
from app.models.learning import Room, Submission, Task, UserProgress
from app.models.user import Profile
from app.services.audit import record_audit_event
from app.services.lab_lifecycle import ACTIVE_STATES, reconcile_expired_sessions, stop_lab_session

router = APIRouter(prefix="/v1/admin", tags=["admin"])

CONTENT_ADMINS = require_roles("content_admin", "platform_admin")
PLATFORM_ADMINS = require_roles("platform_admin")


class DraftRoomCreate(BaseModel):
    slug: str = Field(min_length=3, max_length=64, pattern=r"^[a-z0-9-]+$")
    title: str = Field(min_length=3, max_length=120)
    summary: str = Field(min_length=10, max_length=500)
    difficulty: str = Field(pattern=r"^(beginner|intermediate|advanced)$")
    estimated_minutes: int = Field(ge=5, le=180, default=30)


class RoleUpdateRequest(BaseModel):
    role: str = Field(pattern=r"^(learner|instructor|content_admin|platform_admin)$")


@router.get("/overview")
def admin_overview(
    _admin: Profile = Depends(CONTENT_ADMINS),
    db: Session = Depends(get_db),
):
    reconcile_expired_sessions(db)
    users_count = db.scalar(select(func.count(Profile.id))) or 0
    rooms_count = db.scalar(select(func.count(Room.id))) or 0
    published_rooms = db.scalar(select(func.count(Room.id)).where(Room.release_state == "published")) or 0
    active_labs = db.scalar(select(func.count(LabSession.id)).where(LabSession.state.in_(ACTIVE_STATES))) or 0
    total_submissions = db.scalar(select(func.count(Submission.id))) or 0
    total_completions = db.scalar(select(func.count(UserProgress.id))) or 0

    return {
        "users_count": int(users_count),
        "rooms_count": int(rooms_count),
        "published_rooms": int(published_rooms),
        "active_labs": int(active_labs),
        "total_submissions": int(total_submissions),
        "total_completions": int(total_completions),
    }


@router.get("/users")
def list_users(
    _admin: Profile = Depends(PLATFORM_ADMINS),
    db: Session = Depends(get_db),
):
    users = db.scalars(select(Profile).order_by(Profile.created_at.desc())).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "handle": u.handle,
            "display_name": u.display_name,
            "role": u.role,
            "tier": u.tier,
            "status": u.status,
            "current_streak": u.current_streak,
        }
        for u in users
    ]


@router.patch("/users/{user_id}/role")
def update_user_role(
    user_id: str,
    payload: RoleUpdateRequest,
    request: Request,
    admin: Profile = Depends(PLATFORM_ADMINS),
    db: Session = Depends(get_db),
):
    target = db.get(Profile, user_id)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    old_role = target.role
    target.role = payload.role
    record_audit_event(
        db,
        actor_id=admin.id,
        action="admin.role_updated",
        object_ref=f"profile:{target.id}",
        correlation_id=get_correlation_id(request),
        metadata={"old_role": old_role, "new_role": payload.role},
    )
    db.commit()
    return {"id": target.id, "role": target.role}


@router.get("/rooms")
def list_all_rooms(
    _admin: Profile = Depends(CONTENT_ADMINS),
    db: Session = Depends(get_db),
):
    rooms = db.scalars(select(Room).order_by(Room.created_at.desc())).all()
    return [
        {
            "id": r.id,
            "slug": r.slug,
            "title": r.title,
            "difficulty": r.difficulty,
            "release_state": r.release_state,
            "version": r.version,
        }
        for r in rooms
    ]


@router.post("/rooms", status_code=status.HTTP_201_CREATED)
def create_draft_room(
    payload: DraftRoomCreate,
    request: Request,
    admin: Profile = Depends(CONTENT_ADMINS),
    db: Session = Depends(get_db),
):
    if db.scalar(select(Room).where(Room.slug == payload.slug)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Room slug already exists.")

    room = Room(
        slug=payload.slug,
        title=payload.title,
        summary=payload.summary,
        difficulty=payload.difficulty,
        estimated_minutes=payload.estimated_minutes,
        release_state="draft",
        author_id=admin.id,
    )
    db.add(room)
    db.flush()
    record_audit_event(
        db,
        actor_id=admin.id,
        action="admin.room_created",
        object_ref=f"room:{room.slug}",
        correlation_id=get_correlation_id(request),
    )
    db.commit()
    return {"id": room.id, "slug": room.slug, "release_state": room.release_state}


@router.post("/rooms/{room_id}/publish")
def publish_room(
    room_id: str,
    request: Request,
    admin: Profile = Depends(CONTENT_ADMINS),
    db: Session = Depends(get_db),
):
    room = db.get(Room, room_id)
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found.")

    room.release_state = "published"
    record_audit_event(
        db,
        actor_id=admin.id,
        action="admin.room_published",
        object_ref=f"room:{room.slug}",
        correlation_id=get_correlation_id(request),
    )
    db.commit()
    return {"id": room.id, "slug": room.slug, "release_state": room.release_state}


@router.get("/labs")
def list_lab_sessions(
    _admin: Profile = Depends(PLATFORM_ADMINS),
    db: Session = Depends(get_db),
):
    reconcile_expired_sessions(db)
    sessions = db.scalars(select(LabSession).order_by(LabSession.started_at.desc()).limit(50)).all()
    return [
        {
            "id": s.id,
            "user_id": s.user_id,
            "room_id": s.room_id,
            "state": s.state,
            "adapter_type": s.adapter_type,
            "cleanup_state": s.cleanup_state,
            "expires_at": s.expires_at.isoformat(),
        }
        for s in sessions
    ]


@router.post("/labs/{session_id}/kill")
def admin_kill_lab(
    session_id: str,
    request: Request,
    admin: Profile = Depends(PLATFORM_ADMINS),
    db: Session = Depends(get_db),
):
    session = db.get(LabSession, session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab session not found.")
    stopped = stop_lab_session(
        db, session, actor_id=admin.id, reason="admin_kill", correlation_id=get_correlation_id(request)
    )
    return {"id": stopped.id, "state": stopped.state, "cleanup_state": stopped.cleanup_state}


@router.get("/audit")
def list_audit_events(
    _admin: Profile = Depends(PLATFORM_ADMINS),
    db: Session = Depends(get_db),
):
    events = db.scalars(select(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(100)).all()
    return [
        {
            "id": e.id,
            "actor_id": e.actor_id,
            "action": e.action,
            "object_ref": e.object_ref,
            "correlation_id": e.correlation_id,
            "metadata": e.metadata_json,
            "created_at": e.created_at.isoformat(),
        }
        for e in events
    ]

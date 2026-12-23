"""Lab profiles, lab sessions, and append-only audit events."""

import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class LabProfile(Base):
    __tablename__ = "lab_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    isolation_tier: Mapped[str] = mapped_column(String(32), nullable=False, default="simulated")
    image_digest: Mapped[str] = mapped_column(String(128), nullable=False, default="simulated-v1")
    cpu_limit: Mapped[str] = mapped_column(String(16), nullable=False, default="0.5")
    memory_limit: Mapped[str] = mapped_column(String(16), nullable=False, default="512Mi")
    pids_limit: Mapped[int] = mapped_column(Integer, nullable=False, default=64)
    disk_limit: Mapped[str] = mapped_column(String(16), nullable=False, default="1Gi")
    session_ttl_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=45)
    idle_timeout_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    egress_policy: Mapped[str] = mapped_column(String(32), nullable=False, default="deny-by-default")
    manifest_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)


class LabSession(Base):
    __tablename__ = "lab_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    room_id: Mapped[str] = mapped_column(String(36), ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    lab_profile_id: Mapped[str] = mapped_column(String(36), ForeignKey("lab_profiles.id", ondelete="RESTRICT"), nullable=False)
    state: Mapped[str] = mapped_column(String(24), nullable=False, default="REQUESTED", index=True)
    adapter_type: Mapped[str] = mapped_column(String(32), nullable=False, default="simulated")
    workload_ref: Mapped[str | None] = mapped_column(String(128), nullable=True)
    gateway_token_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    cleanup_state: Mapped[str] = mapped_column(String(24), nullable=False, default="pending")
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_activity_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    stopped_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    lab_profile = relationship("LabProfile")
    room = relationship("Room")


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    actor_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    object_ref: Mapped[str] = mapped_column(String(128), nullable=False)
    correlation_id: Mapped[str] = mapped_column(String(64), nullable=False, default="system")
    metadata_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False, index=True)

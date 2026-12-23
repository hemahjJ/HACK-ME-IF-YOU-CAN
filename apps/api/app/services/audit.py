"""Append-only security audit event service."""

from typing import Any
from sqlalchemy.orm import Session

from app.models.lab import AuditEvent


def record_audit_event(
    db: Session,
    *,
    actor_id: str | None,
    action: str,
    object_ref: str,
    correlation_id: str = "system",
    metadata: dict[str, Any] | None = None,
) -> AuditEvent:
    """Write an immutable audit event without storing secrets."""
    event = AuditEvent(
        actor_id=actor_id,
        action=action,
        object_ref=object_ref,
        correlation_id=correlation_id,
        metadata_json=metadata or {},
    )
    db.add(event)
    return event

"""Pydantic schemas for lab lifecycle and Stage A simulated execution."""

from datetime import datetime
from pydantic import BaseModel, Field


class LabSessionCreate(BaseModel):
    room_id: str


class LabSessionOut(BaseModel):
    id: str
    room_id: str
    room_slug: str
    state: str
    adapter_type: str
    cleanup_state: str
    started_at: datetime
    expires_at: datetime
    time_remaining_seconds: int
    stopped_at: datetime | None = None
    safety_notice: str = (
        "Isolated Stage A simulated environment. No host shell or external network access."
    )


class LabExecuteRequest(BaseModel):
    command: str = Field(min_length=1, max_length=256)


class LabExecuteResponse(BaseModel):
    session_id: str
    command: str
    stdout: str
    exit_code: int
    time_remaining_seconds: int

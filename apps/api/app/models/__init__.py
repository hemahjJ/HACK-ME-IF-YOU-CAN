"""Export all ORM models for Alembic metadata discovery."""

from app.models.user import Achievement, Profile, UserAchievement
from app.models.learning import (
    Enrollment,
    Hint,
    HintUsage,
    LearningPath,
    Module,
    Question,
    Room,
    Submission,
    Task,
    UserProgress,
    XPTransaction,
)
from app.models.lab import AuditEvent, LabProfile, LabSession

__all__ = [
    "Profile",
    "Achievement",
    "UserAchievement",
    "LearningPath",
    "Module",
    "Room",
    "Task",
    "Question",
    "Hint",
    "HintUsage",
    "Enrollment",
    "Submission",
    "UserProgress",
    "XPTransaction",
    "LabProfile",
    "LabSession",
    "AuditEvent",
]

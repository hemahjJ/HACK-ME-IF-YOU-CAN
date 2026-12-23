"""Pydantic schemas for learning paths, rooms, tasks, hints, submissions, and progress."""

from datetime import datetime
from pydantic import BaseModel, Field


class HintOut(BaseModel):
    id: str
    position: int
    xp_cost: int
    unlocked: bool = False
    content: str | None = None


class QuestionOut(BaseModel):
    id: str
    prompt: str
    question_type: str
    max_attempts: int
    attempts_used: int = 0
    is_solved: bool = False
    hints: list[HintOut] = Field(default_factory=list)


class TaskOut(BaseModel):
    id: str
    position: int
    title: str
    content_markdown: str
    is_required: bool
    xp_reward: int
    completed: bool = False
    questions: list[QuestionOut] = Field(default_factory=list)


class RoomSummaryOut(BaseModel):
    id: str
    slug: str
    title: str
    summary: str
    difficulty: str
    estimated_minutes: int
    release_state: str
    has_lab: bool = False
    completed_tasks: int = 0
    total_tasks: int = 0


class RoomDetailOut(RoomSummaryOut):
    version: str
    learning_objectives: list[str]
    prerequisites: list[str]
    lab_profile_slug: str | None = None
    tasks: list[TaskOut] = Field(default_factory=list)


class ModuleOut(BaseModel):
    id: str
    position: int
    title: str
    description: str
    rooms: list[RoomSummaryOut] = Field(default_factory=list)


class PathSummaryOut(BaseModel):
    id: str
    slug: str
    title: str
    description: str
    level: str
    estimated_hours: int
    published_version: str
    room_count: int = 0
    enrolled: bool = False
    progress_percent: int = 0


class PathDetailOut(PathSummaryOut):
    modules: list[ModuleOut] = Field(default_factory=list)


class EnrollmentCreate(BaseModel):
    path_id: str


class SubmissionCreate(BaseModel):
    question_id: str
    answer: str = Field(min_length=1, max_length=500)


class SubmissionFeedback(BaseModel):
    summary: str
    explanation: str
    next_action: str


class RoomProgressSummary(BaseModel):
    completed_tasks: int
    total_tasks: int


class SubmissionResponse(BaseModel):
    submission_id: str
    status: str  # "correct" | "incorrect"
    task_completed: bool
    room_progress: RoomProgressSummary
    xp_awarded: int
    newly_awarded_badges: list[str] = Field(default_factory=list)
    feedback: SubmissionFeedback


class HintUnlockResponse(BaseModel):
    hint_id: str
    content: str
    xp_deducted: int
    total_xp: int


class AchievementOut(BaseModel):
    id: str
    slug: str
    title: str
    description: str
    badge_icon: str
    awarded: bool = False
    awarded_at: datetime | None = None


class LeaderboardEntryOut(BaseModel):
    rank: int
    handle: str
    display_name: str
    total_xp: int
    current_streak: int
    rooms_completed: int

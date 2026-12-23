"""Deterministic answer normalization, grading, XP ledger, streaks, and badge awards."""

import hashlib
import re
from datetime import date, timedelta, timezone, datetime
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.learning import (
    Enrollment,
    Hint,
    HintUsage,
    Question,
    Room,
    Submission,
    Task,
    UserProgress,
    XPTransaction,
)
from app.models.user import Achievement, Profile, UserAchievement


def normalize_answer(value: str) -> str:
    """Normalize whitespace and case for deterministic comparison."""
    return " ".join(value.strip().lower().split())


def hash_answer(value: str) -> str:
    return hashlib.sha256(normalize_answer(value).encode("utf-8")).hexdigest()


def check_answer(question: Question, submitted: str) -> bool:
    """Grade answer server-side without ever exposing expected answers."""
    if question.question_type == "exact":
        return submitted.strip() == question.expected_answer_normalized
    if question.question_type == "regex":
        return bool(re.fullmatch(question.expected_answer_normalized, submitted.strip(), re.IGNORECASE))
    # Default: normalized
    return normalize_answer(submitted) == normalize_answer(question.expected_answer_normalized)


def get_user_total_xp(db: Session, user_id: str) -> int:
    total = db.scalar(select(func.coalesce(func.sum(XPTransaction.amount), 0)).where(XPTransaction.user_id == user_id))
    return max(0, int(total or 0))


def update_user_streak(db: Session, user: Profile) -> None:
    """Update daily learning streak based on UTC date."""
    today = datetime.now(timezone.utc).date()
    if user.last_active_date == today:
        return
    if user.last_active_date == today - timedelta(days=1):
        user.current_streak += 1
    else:
        user.current_streak = 1
    if user.current_streak > user.longest_streak:
        user.longest_streak = user.current_streak
    user.last_active_date = today
    db.add(user)


def evaluate_achievements(db: Session, user: Profile) -> list[str]:
    """Award any newly satisfied achievements idempotently and return their titles."""
    newly_awarded: list[str] = []
    existing_ids = set(
        db.scalars(select(UserAchievement.achievement_id).where(UserAchievement.user_id == user.id)).all()
    )
    all_achievements = db.scalars(select(Achievement)).all()
    if not all_achievements:
        return newly_awarded

    tasks_completed = db.scalar(
        select(func.count(UserProgress.id)).where(UserProgress.user_id == user.id)
    ) or 0
    total_xp = get_user_total_xp(db, user.id)
    enrollments_count = db.scalar(
        select(func.count(Enrollment.id)).where(Enrollment.user_id == user.id)
    ) or 0

    # Compute completed rooms
    rooms_completed = 0
    room_ids = db.scalars(
        select(UserProgress.room_id).where(UserProgress.user_id == user.id).distinct()
    ).all()
    for rid in room_ids:
        req_tasks = db.scalar(
            select(func.count(Task.id)).where(Task.room_id == rid, Task.is_required.is_(True))
        ) or 0
        done_tasks = db.scalar(
            select(func.count(UserProgress.id))
            .join(Task, Task.id == UserProgress.task_id)
            .where(UserProgress.user_id == user.id, UserProgress.room_id == rid, Task.is_required.is_(True))
        ) or 0
        if req_tasks > 0 and done_tasks >= req_tasks:
            rooms_completed += 1

    metrics = {
        "tasks_completed": int(tasks_completed),
        "rooms_completed": rooms_completed,
        "streak_days": user.current_streak,
        "total_xp": total_xp,
        "enrollments": int(enrollments_count),
    }

    for ach in all_achievements:
        if ach.id in existing_ids:
            continue
        if metrics.get(ach.rule_type, 0) >= ach.rule_threshold:
            db.add(UserAchievement(user_id=user.id, achievement_id=ach.id))
            newly_awarded.append(ach.title)

    return newly_awarded


def award_xp_idempotent(db: Session, user_id: str, source_type: str, source_id: str, amount: int) -> int:
    """Insert an append-only XP transaction if not already recorded."""
    existing = db.scalar(
        select(XPTransaction).where(
            XPTransaction.user_id == user_id,
            XPTransaction.source_type == source_type,
            XPTransaction.source_id == source_id,
        )
    )
    if existing:
        return 0
    db.add(XPTransaction(user_id=user_id, source_type=source_type, source_id=source_id, amount=amount))
    return amount


def unlock_hint_for_user(db: Session, user: Profile, hint: Hint) -> tuple[int, int]:
    """Unlock a hint idempotently, deducting XP cost without dropping below 0 total XP."""
    existing = db.scalar(
        select(HintUsage).where(HintUsage.user_id == user.id, HintUsage.hint_id == hint.id)
    )
    if existing:
        return 0, get_user_total_xp(db, user.id)

    db.add(HintUsage(user_id=user.id, hint_id=hint.id))
    current_xp = get_user_total_xp(db, user.id)
    deduct = min(hint.xp_cost, current_xp) if current_xp > 0 else 0
    if deduct > 0:
        award_xp_idempotent(db, user.id, "hint", hint.id, -deduct)
    db.flush()
    return deduct, get_user_total_xp(db, user.id)


def record_submission_and_grade(
    db: Session, user: Profile, question: Question, answer: str
) -> dict:
    """Validate answer, record submission, update progress/XP/streaks/badges."""
    attempts_used = db.scalar(
        select(func.count(Submission.id)).where(
            Submission.user_id == user.id, Submission.question_id == question.id
        )
    ) or 0

    is_correct = check_answer(question, answer)
    sub = Submission(
        user_id=user.id,
        question_id=question.id,
        submitted_value_preview=answer.strip()[:100],
        is_correct=is_correct,
        attempt_number=int(attempts_used) + 1,
    )
    db.add(sub)
    db.flush()

    task = db.get(Task, question.task_id)
    room_id = task.room_id
    xp_awarded = 0
    task_completed = False
    newly_awarded_badges: list[str] = []

    if is_correct:
        existing_progress = db.scalar(
            select(UserProgress).where(
                UserProgress.user_id == user.id, UserProgress.task_id == task.id
            )
        )
        if not existing_progress:
            db.add(UserProgress(user_id=user.id, room_id=room_id, task_id=task.id, state="completed"))
            xp_awarded = award_xp_idempotent(db, user.id, "task", task.id, task.xp_reward)
        task_completed = True
        update_user_streak(db, user)
        db.flush()
        newly_awarded_badges = evaluate_achievements(db, user)

    total_tasks = db.scalar(select(func.count(Task.id)).where(Task.room_id == room_id)) or 0
    completed_tasks = db.scalar(
        select(func.count(UserProgress.id)).where(
            UserProgress.user_id == user.id, UserProgress.room_id == room_id
        )
    ) or 0

    db.commit()

    return {
        "submission_id": sub.id,
        "status": "correct" if is_correct else "incorrect",
        "task_completed": task_completed,
        "room_progress": {
            "completed_tasks": int(completed_tasks),
            "total_tasks": int(total_tasks),
        },
        "xp_awarded": xp_awarded,
        "newly_awarded_badges": newly_awarded_badges,
        "feedback": {
            "summary": "Correct." if is_correct else "Not quite right.",
            "explanation": question.explanation if is_correct else "Review the task evidence and try again.",
            "next_action": "Continue to the next task." if is_correct else "Check a progressive hint if needed.",
        },
    }

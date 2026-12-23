"""Learning paths, rooms, enrollments, submissions, hints, achievements, and leaderboard."""

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.core.deps import check_rate_limit, get_correlation_id, get_current_user, get_optional_user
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
from app.models.user import Achievement, Profile, UserAchievement
from app.schemas.learning import (
    AchievementOut,
    EnrollmentCreate,
    HintOut,
    HintUnlockResponse,
    LeaderboardEntryOut,
    ModuleOut,
    PathDetailOut,
    PathSummaryOut,
    QuestionOut,
    RoomDetailOut,
    RoomSummaryOut,
    SubmissionCreate,
    SubmissionResponse,
    TaskOut,
)
from app.services.audit import record_audit_event
from app.services.grading import (
    evaluate_achievements,
    get_user_total_xp,
    record_submission_and_grade,
    unlock_hint_for_user,
)

router = APIRouter(prefix="/v1", tags=["learning"])


def _room_progress_counts(db: Session, room: Room, user: Profile | None) -> tuple[int, int]:
    total_tasks = len(room.tasks)
    if not user or total_tasks == 0:
        return 0, total_tasks
    completed = db.scalar(
        select(func.count(UserProgress.id)).where(
            UserProgress.user_id == user.id, UserProgress.room_id == room.id
        )
    ) or 0
    return int(completed), total_tasks


@router.get("/paths", response_model=list[PathSummaryOut])
def list_paths(
    level: str | None = Query(default=None),
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: Profile | None = Depends(get_optional_user),
):
    stmt = (
        select(LearningPath)
        .where(LearningPath.is_published.is_(True))
        .options(selectinload(LearningPath.modules).selectinload(Module.rooms).selectinload(Room.tasks))
    )
    if level:
        stmt = stmt.where(LearningPath.level == level.lower())
    paths = db.scalars(stmt).all()

    enrolled_ids: set[str] = set()
    completed_task_ids: set[str] = set()
    if current_user:
        enrolled_ids = set(
            db.scalars(select(Enrollment.path_id).where(Enrollment.user_id == current_user.id)).all()
        )
        completed_task_ids = set(
            db.scalars(select(UserProgress.task_id).where(UserProgress.user_id == current_user.id)).all()
        )

    results: list[PathSummaryOut] = []
    for p in paths:
        if q and q.lower() not in p.title.lower() and q.lower() not in p.description.lower():
            continue
        pub_rooms = [r for m in p.modules for r in m.rooms if r.release_state == "published"]
        all_tasks = [t for r in pub_rooms for t in r.tasks]
        done_count = sum(1 for t in all_tasks if t.id in completed_task_ids)
        pct = int((done_count / len(all_tasks)) * 100) if all_tasks else 0
        results.append(
            PathSummaryOut(
                id=p.id,
                slug=p.slug,
                title=p.title,
                description=p.description,
                level=p.level,
                estimated_hours=p.estimated_hours,
                published_version=p.published_version,
                room_count=len(pub_rooms),
                enrolled=p.id in enrolled_ids,
                progress_percent=pct,
            )
        )
    return results


@router.get("/paths/{slug}", response_model=PathDetailOut)
def get_path_detail(
    slug: str,
    db: Session = Depends(get_db),
    current_user: Profile | None = Depends(get_optional_user),
):
    path = db.scalar(
        select(LearningPath)
        .where(LearningPath.slug == slug, LearningPath.is_published.is_(True))
        .options(selectinload(LearningPath.modules).selectinload(Module.rooms).selectinload(Room.tasks))
    )
    if not path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning path not found.")

    enrolled = False
    completed_task_ids: set[str] = set()
    if current_user:
        enrolled = bool(
            db.scalar(
                select(Enrollment.id).where(
                    Enrollment.user_id == current_user.id, Enrollment.path_id == path.id
                )
            )
        )
        completed_task_ids = set(
            db.scalars(select(UserProgress.task_id).where(UserProgress.user_id == current_user.id)).all()
        )

    modules_out: list[ModuleOut] = []
    total_tasks = 0
    done_tasks = 0
    room_count = 0

    for mod in path.modules:
        rooms_out: list[RoomSummaryOut] = []
        for room in mod.rooms:
            if room.release_state != "published":
                continue
            room_count += 1
            r_total = len(room.tasks)
            r_done = sum(1 for t in room.tasks if t.id in completed_task_ids)
            total_tasks += r_total
            done_tasks += r_done
            rooms_out.append(
                RoomSummaryOut(
                    id=room.id,
                    slug=room.slug,
                    title=room.title,
                    summary=room.summary,
                    difficulty=room.difficulty,
                    estimated_minutes=room.estimated_minutes,
                    release_state=room.release_state,
                    has_lab=room.lab_profile_id is not None,
                    completed_tasks=r_done,
                    total_tasks=r_total,
                )
            )
        modules_out.append(
            ModuleOut(
                id=mod.id,
                position=mod.position,
                title=mod.title,
                description=mod.description,
                rooms=rooms_out,
            )
        )

    pct = int((done_tasks / total_tasks) * 100) if total_tasks else 0
    return PathDetailOut(
        id=path.id,
        slug=path.slug,
        title=path.title,
        description=path.description,
        level=path.level,
        estimated_hours=path.estimated_hours,
        published_version=path.published_version,
        room_count=room_count,
        enrolled=enrolled,
        progress_percent=pct,
        modules=modules_out,
    )


@router.post("/enrollments", status_code=status.HTTP_201_CREATED)
def enroll_in_path(
    payload: EnrollmentCreate,
    request: Request,
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    path = db.scalar(
        select(LearningPath).where(LearningPath.id == payload.path_id, LearningPath.is_published.is_(True))
    )
    if not path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning path not found.")

    existing = db.scalar(
        select(Enrollment).where(Enrollment.user_id == current_user.id, Enrollment.path_id == path.id)
    )
    if existing:
        return {"enrollment_id": existing.id, "path_id": path.id, "status": existing.status}

    enrollment = Enrollment(user_id=current_user.id, path_id=path.id, status="active")
    db.add(enrollment)
    db.flush()
    evaluate_achievements(db, current_user)
    record_audit_event(
        db,
        actor_id=current_user.id,
        action="learning.enroll",
        object_ref=f"path:{path.slug}",
        correlation_id=get_correlation_id(request),
    )
    db.commit()
    return {"enrollment_id": enrollment.id, "path_id": path.id, "status": "active"}


@router.get("/rooms", response_model=list[RoomSummaryOut])
def list_rooms(
    difficulty: str | None = Query(default=None),
    q: str | None = Query(default=None),
    has_lab: bool | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: Profile | None = Depends(get_optional_user),
):
    stmt = (
        select(Room)
        .where(Room.release_state == "published")
        .options(selectinload(Room.tasks))
        .order_by(Room.title)
    )
    if difficulty:
        stmt = stmt.where(Room.difficulty == difficulty.lower())
    if has_lab is True:
        stmt = stmt.where(Room.lab_profile_id.is_not(None))
    elif has_lab is False:
        stmt = stmt.where(Room.lab_profile_id.is_(None))

    rooms = db.scalars(stmt).all()
    results: list[RoomSummaryOut] = []
    for room in rooms:
        if q and q.lower() not in room.title.lower() and q.lower() not in room.summary.lower():
            continue
        done, total = _room_progress_counts(db, room, current_user)
        results.append(
            RoomSummaryOut(
                id=room.id,
                slug=room.slug,
                title=room.title,
                summary=room.summary,
                difficulty=room.difficulty,
                estimated_minutes=room.estimated_minutes,
                release_state=room.release_state,
                has_lab=room.lab_profile_id is not None,
                completed_tasks=done,
                total_tasks=total,
            )
        )
    return results


@router.get("/rooms/{slug}", response_model=RoomDetailOut)
def get_room_detail(
    slug: str,
    db: Session = Depends(get_db),
    current_user: Profile | None = Depends(get_optional_user),
):
    room = db.scalar(
        select(Room)
        .where(Room.slug == slug, Room.release_state == "published")
        .options(
            selectinload(Room.lab_profile),
            selectinload(Room.tasks).selectinload(Task.questions).selectinload(Question.hints),
        )
    )
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found.")

    completed_task_ids: set[str] = set()
    unlocked_hint_ids: set[str] = set()
    attempts_by_q: dict[str, int] = {}
    solved_q_ids: set[str] = set()

    if current_user:
        completed_task_ids = set(
            db.scalars(
                select(UserProgress.task_id).where(
                    UserProgress.user_id == current_user.id, UserProgress.room_id == room.id
                )
            ).all()
        )
        unlocked_hint_ids = set(
            db.scalars(select(HintUsage.hint_id).where(HintUsage.user_id == current_user.id)).all()
        )
        subs = db.scalars(select(Submission).where(Submission.user_id == current_user.id)).all()
        for s in subs:
            attempts_by_q[s.question_id] = attempts_by_q.get(s.question_id, 0) + 1
            if s.is_correct:
                solved_q_ids.add(s.question_id)

    tasks_out: list[TaskOut] = []
    for task in room.tasks:
        q_out_list: list[QuestionOut] = []
        for q in task.questions:
            hints_out = [
                HintOut(
                    id=h.id,
                    position=h.position,
                    xp_cost=h.xp_cost,
                    unlocked=h.id in unlocked_hint_ids,
                    content=h.content if h.id in unlocked_hint_ids else None,
                )
                for h in q.hints
            ]
            q_out_list.append(
                QuestionOut(
                    id=q.id,
                    prompt=q.prompt,
                    question_type=q.question_type,
                    max_attempts=q.max_attempts,
                    attempts_used=attempts_by_q.get(q.id, 0),
                    is_solved=q.id in solved_q_ids,
                    hints=hints_out,
                )
            )
        tasks_out.append(
            TaskOut(
                id=task.id,
                position=task.position,
                title=task.title,
                content_markdown=task.content_markdown,
                is_required=task.is_required,
                xp_reward=task.xp_reward,
                completed=task.id in completed_task_ids,
                questions=q_out_list,
            )
        )

    done = sum(1 for t in tasks_out if t.completed)
    return RoomDetailOut(
        id=room.id,
        slug=room.slug,
        title=room.title,
        summary=room.summary,
        difficulty=room.difficulty,
        estimated_minutes=room.estimated_minutes,
        release_state=room.release_state,
        has_lab=room.lab_profile_id is not None,
        completed_tasks=done,
        total_tasks=len(tasks_out),
        version=room.version,
        learning_objectives=room.learning_objectives_json or [],
        prerequisites=room.prerequisites_json or [],
        lab_profile_slug=room.lab_profile.slug if room.lab_profile else None,
        tasks=tasks_out,
    )


@router.post("/submissions", response_model=SubmissionResponse)
def submit_answer(
    payload: SubmissionCreate,
    request: Request,
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    check_rate_limit(f"submit:{current_user.id}:{payload.question_id}", max_requests=12, window_seconds=60)

    question = db.scalar(
        select(Question)
        .where(Question.id == payload.question_id)
        .options(selectinload(Question.task).selectinload(Task.room))
    )
    if not question or question.task.room.release_state != "published":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")

    attempts = db.scalar(
        select(func.count(Submission.id)).where(
            Submission.user_id == current_user.id, Submission.question_id == question.id
        )
    ) or 0
    if int(attempts) >= question.max_attempts:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum attempts reached for this question.",
        )

    result = record_submission_and_grade(db, current_user, question, payload.answer)
    return SubmissionResponse(**result)


@router.post("/hints/{hint_id}/unlock", response_model=HintUnlockResponse)
def unlock_hint(
    hint_id: str,
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    hint = db.get(Hint, hint_id)
    if not hint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hint not found.")

    deducted, total_xp = unlock_hint_for_user(db, current_user, hint)
    db.commit()
    return HintUnlockResponse(
        hint_id=hint.id,
        content=hint.content,
        xp_deducted=deducted,
        total_xp=total_xp,
    )


@router.get("/progress/me")
def get_my_progress(
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    total_xp = get_user_total_xp(db, current_user.id)
    completed_tasks = db.scalar(
        select(func.count(UserProgress.id)).where(UserProgress.user_id == current_user.id)
    ) or 0
    enrollments = db.scalars(
        select(Enrollment)
        .where(Enrollment.user_id == current_user.id)
        .options(selectinload(Enrollment.path).selectinload(LearningPath.modules).selectinload(Module.rooms).selectinload(Room.tasks))
    ).all()

    completed_task_ids = set(
        db.scalars(select(UserProgress.task_id).where(UserProgress.user_id == current_user.id)).all()
    )

    enrolled_paths = []
    next_recommendation = None

    for enr in enrollments:
        p = enr.path
        pub_rooms = [r for m in p.modules for r in m.rooms if r.release_state == "published"]
        all_tasks = [t for r in pub_rooms for t in r.tasks]
        done = sum(1 for t in all_tasks if t.id in completed_task_ids)
        pct = int((done / len(all_tasks)) * 100) if all_tasks else 0
        enrolled_paths.append({
            "path_id": p.id,
            "slug": p.slug,
            "title": p.title,
            "progress_percent": pct,
            "completed_tasks": done,
            "total_tasks": len(all_tasks),
        })
        if next_recommendation is None:
            for r in pub_rooms:
                for t in r.tasks:
                    if t.id not in completed_task_ids:
                        next_recommendation = {
                            "room_slug": r.slug,
                            "room_title": r.title,
                            "task_title": t.title,
                        }
                        break
                if next_recommendation:
                    break

    if next_recommendation is None:
        first_room = db.scalar(select(Room).where(Room.release_state == "published").order_by(Room.created_at))
        if first_room:
            next_recommendation = {
                "room_slug": first_room.slug,
                "room_title": first_room.title,
                "task_title": "Start this room",
            }

    recent_progress = db.scalars(
        select(UserProgress)
        .where(UserProgress.user_id == current_user.id)
        .order_by(UserProgress.completed_at.desc())
        .limit(8)
    ).all()

    recent_activity = []
    for rp in recent_progress:
        task = db.get(Task, rp.task_id)
        room = db.get(Room, rp.room_id)
        if task and room:
            recent_activity.append({
                "room_slug": room.slug,
                "room_title": room.title,
                "task_title": task.title,
                "completed_at": rp.completed_at.isoformat(),
            })

    badges_count = db.scalar(
        select(func.count(UserAchievement.id)).where(UserAchievement.user_id == current_user.id)
    ) or 0

    return {
        "total_xp": total_xp,
        "completed_tasks": int(completed_tasks),
        "badges_earned": int(badges_count),
        "current_streak": current_user.current_streak,
        "longest_streak": current_user.longest_streak,
        "enrolled_paths": enrolled_paths,
        "next_recommended": next_recommendation,
        "recent_activity": recent_activity,
    }


@router.get("/achievements/me", response_model=list[AchievementOut])
def get_my_achievements(
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    all_ach = db.scalars(select(Achievement)).all()
    user_ach = {
        ua.achievement_id: ua.awarded_at
        for ua in db.scalars(select(UserAchievement).where(UserAchievement.user_id == current_user.id)).all()
    }
    return [
        AchievementOut(
            id=a.id,
            slug=a.slug,
            title=a.title,
            description=a.description,
            badge_icon=a.badge_icon,
            awarded=a.id in user_ach,
            awarded_at=user_ach.get(a.id),
        )
        for a in all_ach
    ]


@router.get("/leaderboard", response_model=list[LeaderboardEntryOut])
def get_leaderboard(
    limit: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    users = db.scalars(select(Profile).where(Profile.status == "active")).all()
    entries = []
    for u in users:
        xp = get_user_total_xp(db, u.id)
        completed_rooms = db.scalar(
            select(func.count(func.distinct(UserProgress.room_id))).where(UserProgress.user_id == u.id)
        ) or 0
        entries.append({
            "handle": u.handle,
            "display_name": u.display_name,
            "total_xp": xp,
            "current_streak": u.current_streak,
            "rooms_completed": int(completed_rooms),
        })

    entries.sort(key=lambda x: (x["total_xp"], x["current_streak"]), reverse=True)
    return [
        LeaderboardEntryOut(rank=idx, **item)
        for idx, item in enumerate(entries[:limit], start=1)
    ]

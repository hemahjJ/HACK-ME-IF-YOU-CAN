"""Authentication and profile endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import check_rate_limit, get_correlation_id, get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import Profile
from app.schemas.auth import (
    AuthTokenResponse,
    LoginRequest,
    PasswordResetRequest,
    ProfileOut,
    RegisterRequest,
)
from app.services.audit import record_audit_event
from app.services.grading import get_user_total_xp

router = APIRouter(prefix="/v1/auth", tags=["auth"])


def _to_profile_out(db: Session, user: Profile) -> ProfileOut:
    return ProfileOut(
        id=user.id,
        email=user.email,
        handle=user.handle,
        display_name=user.display_name,
        role=user.role,
        tier=user.tier,
        status=user.status,
        total_xp=get_user_total_xp(db, user.id),
        current_streak=user.current_streak,
        longest_streak=user.longest_streak,
        created_at=user.created_at,
    )


@router.post("/register", response_model=AuthTokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"register:{client_ip}", max_requests=15, window_seconds=60)

    if db.scalar(select(Profile).where(Profile.email == payload.email.lower())):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered.")
    if db.scalar(select(Profile).where(Profile.handle == payload.handle.lower())):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Handle is already taken.")

    user = Profile(
        email=payload.email.lower(),
        handle=payload.handle.lower(),
        display_name=payload.display_name.strip(),
        password_hash=hash_password(payload.password),
        role="learner",
        tier="free",
        status="active",
    )
    db.add(user)
    db.flush()
    record_audit_event(
        db,
        actor_id=user.id,
        action="auth.register",
        object_ref=f"profile:{user.id}",
        correlation_id=get_correlation_id(request),
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id, role=user.role)
    return AuthTokenResponse(access_token=token, user=_to_profile_out(db, user))


@router.post("/login", response_model=AuthTokenResponse)
def login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"login:{client_ip}", max_requests=20, window_seconds=60)

    user = db.scalar(select(Profile).where(Profile.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if user.status != "active":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is suspended.")

    record_audit_event(
        db,
        actor_id=user.id,
        action="auth.login",
        object_ref=f"profile:{user.id}",
        correlation_id=get_correlation_id(request),
    )
    db.commit()
    token = create_access_token(subject=user.id, role=user.role)
    return AuthTokenResponse(access_token=token, user=_to_profile_out(db, user))


@router.post("/logout")
def logout(
    request: Request,
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record_audit_event(
        db,
        actor_id=current_user.id,
        action="auth.logout",
        object_ref=f"profile:{current_user.id}",
        correlation_id=get_correlation_id(request),
    )
    db.commit()
    return {"status": "logged_out"}


@router.post("/password-reset/request")
def request_password_reset(
    payload: PasswordResetRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    # Uniform response to prevent email enumeration
    user = db.scalar(select(Profile).where(Profile.email == payload.email.lower()))
    if user:
        record_audit_event(
            db,
            actor_id=user.id,
            action="auth.password_reset_requested",
            object_ref=f"profile:{user.id}",
            correlation_id=get_correlation_id(request),
        )
        db.commit()
    return {"message": "If an account exists for that email, reset instructions have been queued."}


@router.get("/me", response_model=ProfileOut)
def get_me(
    current_user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _to_profile_out(db, current_user)

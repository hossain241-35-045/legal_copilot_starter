from __future__ import annotations

import hashlib
import hmac
import os
import secrets
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from typing import Literal

import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import PasswordResetOTP, User
from app.security import (
    SECRET_KEY,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

bearer_scheme = HTTPBearer(auto_error=False)
PASSWORD_RESET_GENERIC_MESSAGE = (
    "If an active account exists for this email, a password-reset code has been sent."
)
INVALID_OTP_MESSAGE = "The verification code is invalid or expired. Request a new code and try again."
MAX_OTP_ATTEMPTS = 5


# ---------- Request and response models ----------

class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Full name must contain at least 2 characters.")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class ForgotPasswordRequest(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class VerifyResetOTPRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6, pattern=r"^[0-9]{6}$")

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    reset_token: str = Field(min_length=20, max_length=2048)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    role: Literal["user", "admin"]
    is_active: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ---------- Password reset helpers ----------

def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _as_utc(value: datetime) -> datetime:
    # SQLite may return timezone-aware columns as naive datetimes.
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _positive_env_int(name: str, default: int, maximum: int) -> int:
    try:
        value = int(os.getenv(name, str(default)))
    except (TypeError, ValueError):
        value = default
    return max(1, min(value, maximum))


def _env_bool(name: str, default: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _smtp_configuration() -> dict:
    host = os.getenv("SMTP_HOST", "").strip()
    username = os.getenv("SMTP_USERNAME", "").strip()
    password = os.getenv("SMTP_PASSWORD", "")
    from_email = os.getenv("SMTP_FROM_EMAIL", "").strip() or username
    if not host or not from_email:
        raise RuntimeError("SMTP_HOST and SMTP_FROM_EMAIL must be configured.")
    if username and not password:
        raise RuntimeError("SMTP_PASSWORD is required when SMTP_USERNAME is configured.")
    use_ssl = _env_bool("SMTP_USE_SSL", False)
    use_tls = _env_bool("SMTP_USE_TLS", True)
    if not use_ssl and not use_tls:
        raise RuntimeError("SMTP must use TLS or SSL.")
    try:
        port = int(os.getenv("SMTP_PORT", "465" if use_ssl else "587"))
    except ValueError as exc:
        raise RuntimeError("SMTP_PORT must be a valid port number.") from exc
    if not 1 <= port <= 65535:
        raise RuntimeError("SMTP_PORT must be between 1 and 65535.")
    return {
        "host": host,
        "port": port,
        "username": username,
        "password": password,
        "from_email": from_email,
        "use_ssl": use_ssl,
        "use_tls": use_tls,
    }


def _otp_digest(email: str, otp: str) -> str:
    message = f"{email}:{otp}".encode("utf-8")
    return hmac.new(SECRET_KEY.encode("utf-8"), message, hashlib.sha256).hexdigest()


def send_password_reset_email(to_email: str, full_name: str, otp: str) -> None:
    """Send a one-time password-reset code using configured SMTP credentials."""
    config = _smtp_configuration()
    expiry_minutes = _positive_env_int("OTP_EXPIRY_MINUTES", 10, 30)

    message = EmailMessage()
    message["Subject"] = "Your Legal Copilot password reset code"
    message["From"] = config["from_email"]
    message["To"] = to_email
    message.set_content(
        f"Hello {full_name},\n\n"
        f"Your Legal Copilot password-reset code is: {otp}\n\n"
        f"This code expires in {expiry_minutes} minutes and can be used only once. "
        "You have a limited number of attempts to enter it.\n\n"
        "If you did not request a password reset, you can ignore this email. "
        "Do not share this code with anyone.\n\n"
        "Legal Copilot"
    )

    context = ssl.create_default_context()
    if config["use_ssl"]:
        with smtplib.SMTP_SSL(
            config["host"], config["port"], timeout=15, context=context
        ) as server:
            if config["username"]:
                server.login(config["username"], config["password"])
            server.send_message(message)
    else:
        with smtplib.SMTP(config["host"], config["port"], timeout=15) as server:
            server.ehlo()
            if config["use_tls"]:
                server.starttls(context=context)
                server.ehlo()
            if config["username"]:
                server.login(config["username"], config["password"])
            server.send_message(message)


def _latest_reset_record(db: Session, email: str) -> PasswordResetOTP | None:
    return db.scalar(
        select(PasswordResetOTP)
        .where(PasswordResetOTP.email == email)
        .order_by(PasswordResetOTP.created_at.desc())
        .limit(1)
    )


# ---------- Registration ----------

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(
    request: RegisterRequest,
    db: Session = Depends(get_db),
):
    existing_user = db.scalar(
        select(User).where(User.email == request.email)
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    new_user = User(
        full_name=request.full_name,
        email=request.email,
        password_hash=hash_password(request.password),
        role="user",
        is_active=True,
    )

    db.add(new_user)

    try:
        db.commit()
        db.refresh(new_user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    return new_user


# ---------- Forgot password: send email OTP ----------

@router.post("/forgot-password")
def request_password_reset(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    # Check SMTP configuration before looking up the address so configuration
    # errors do not reveal whether an email belongs to an account.
    try:
        _smtp_configuration()
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password reset email is not configured. Ask the project administrator to configure SMTP.",
        ) from exc

    user = db.scalar(
        select(User).where(
            User.email == request.email,
            User.is_active.is_(True),
        )
    )
    if user is None:
        return {"message": PASSWORD_RESET_GENERIC_MESSAGE}

    now = _utc_now()
    latest = _latest_reset_record(db, request.email)
    cooldown_seconds = _positive_env_int("OTP_RESEND_COOLDOWN_SECONDS", 60, 3600)
    if latest and (_as_utc(latest.created_at) + timedelta(seconds=cooldown_seconds)) > now:
        return {"message": PASSWORD_RESET_GENERIC_MESSAGE}

    # Invalidate any older reset codes for this email before creating a new one.
    old_records = db.scalars(
        select(PasswordResetOTP).where(PasswordResetOTP.email == request.email)
    ).all()
    for old_record in old_records:
        db.delete(old_record)

    otp = f"{secrets.randbelow(1_000_000):06d}"
    expiry_minutes = _positive_env_int("OTP_EXPIRY_MINUTES", 10, 30)
    reset_record = PasswordResetOTP(
        email=request.email,
        otp_hash=_otp_digest(request.email, otp),
        expires_at=now + timedelta(minutes=expiry_minutes),
        created_at=now,
    )
    db.add(reset_record)
    db.commit()
    db.refresh(reset_record)

    try:
        send_password_reset_email(user.email, user.full_name, otp)
    except Exception as exc:
        db.delete(reset_record)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The reset email could not be sent. Check SMTP configuration and try again.",
        ) from exc

    return {"message": PASSWORD_RESET_GENERIC_MESSAGE}


# ---------- Verify email OTP ----------

@router.post("/verify-reset-otp")
def verify_password_reset_otp(
    request: VerifyResetOTPRequest,
    db: Session = Depends(get_db),
):
    record = _latest_reset_record(db, request.email)
    now = _utc_now()

    if (
        record is None
        or record.used_at is not None
        or record.failed_attempts >= MAX_OTP_ATTEMPTS
        or _as_utc(record.expires_at) <= now
    ):
        raise HTTPException(status_code=400, detail=INVALID_OTP_MESSAGE)

    expected_digest = _otp_digest(request.email, request.otp)
    if not hmac.compare_digest(record.otp_hash, expected_digest):
        record.failed_attempts += 1
        db.commit()
        raise HTTPException(status_code=400, detail=INVALID_OTP_MESSAGE)

    if record.verified_at is None:
        record.verified_at = now
        db.commit()

    reset_token = jwt.encode(
        {
            "sub": request.email,
            "purpose": "password_reset",
            "otp_id": record.id,
            "iat": now,
            "exp": now + timedelta(minutes=5),
        },
        SECRET_KEY,
        algorithm="HS256",
    )
    return {
        "message": "Email verified. You can now set a new password.",
        "reset_token": reset_token,
    }


# ---------- Set a new password after OTP verification ----------

@router.post("/reset-password")
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    now = _utc_now()
    try:
        token_payload = jwt.decode(
            request.reset_token,
            SECRET_KEY,
            algorithms=["HS256"],
        )
        if token_payload.get("purpose") != "password_reset" or token_payload.get("sub") != request.email:
            raise ValueError("Invalid reset token purpose or email.")
        otp_record_id = int(token_payload.get("otp_id", 0))
    except (jwt.PyJWTError, ValueError, TypeError):
        raise HTTPException(
            status_code=400,
            detail="The password-reset session is invalid or expired. Verify your email code again.",
        )

    record = db.get(PasswordResetOTP, otp_record_id)
    if (
        record is None
        or record.email != request.email
        or record.verified_at is None
        or record.used_at is not None
        or record.failed_attempts >= MAX_OTP_ATTEMPTS
        or _as_utc(record.expires_at) <= now
    ):
        raise HTTPException(
            status_code=400,
            detail="Verify a valid, unexpired email code before setting a new password.",
        )

    user = db.scalar(
        select(User).where(
            User.email == request.email,
            User.is_active.is_(True),
        )
    )
    if user is None:
        raise HTTPException(status_code=400, detail="The password reset could not be completed.")

    user.password_hash = hash_password(request.new_password)
    record.used_at = now
    db.commit()

    return {"message": "Your password has been reset. Please sign in with your new password."}


# ---------- Login ----------

@router.post("/login", response_model=TokenResponse)
def login_user(
    request: LoginRequest,
    db: Session = Depends(get_db),
):
    user = db.scalar(
        select(User).where(User.email == request.email)
    )

    if not user or not verify_password(
        request.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is inactive.",
        )

    token = create_access_token(
        user_id=user.id,
        role=user.role,
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }


# ---------- Current user profile ----------

def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub", ""))
    except (jwt.PyJWTError, ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.get(User, user_id)

    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or inactive.",
        )

    return user


@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user

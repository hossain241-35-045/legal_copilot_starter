from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class User(Base):
    __tablename__ = "users"

    __table_args__ = (
        CheckConstraint("role IN ('user', 'admin')", name="check_user_role"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), default="user", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )


class LawyerProfile(Base):
    """Directory profile. Prototype records are explicitly marked as demo data."""

    __tablename__ = "lawyer_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    headline: Mapped[str] = mapped_column(String(180), nullable=False)
    bio: Mapped[str] = mapped_column(Text, nullable=False)
    expertise: Mapped[str] = mapped_column(String(500), nullable=False)
    experience_years: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    district: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    court: Mapped[str] = mapped_column(String(120), nullable=False)
    languages: Mapped[str] = mapped_column(String(160), default="Bangla", nullable=False)
    consultation_modes: Mapped[str] = mapped_column(String(80), default="Online", nullable=False)
    fee_amount: Mapped[int] = mapped_column(Integer, nullable=False)
    fee_currency: Mapped[str] = mapped_column(String(8), default="BDT", nullable=False)
    fee_unit: Mapped[str] = mapped_column(String(80), default="per 30-minute session", nullable=False)
    fee_note: Mapped[str] = mapped_column(String(220), nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), default="demo_unverified", nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )


class LegalQuestionHistory(Base):
    """Private saved question record; every query is scoped to its owner."""

    __tablename__ = "legal_question_history"
    __table_args__ = (
        Index("ix_history_user_created", "user_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question: Mapped[str] = mapped_column(String(1000), nullable=False)
    answer_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    result_status: Mapped[str] = mapped_column(String(40), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )



class AdminLegalSource(Base):
    """Additional legal-source entries managed by authenticated administrators."""

    __tablename__ = "admin_legal_sources"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    act_title: Mapped[str] = mapped_column(String(180), nullable=False)
    act_number: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    section: Mapped[str] = mapped_column(String(100), nullable=False)
    section_title: Mapped[str] = mapped_column(String(220), nullable=False)
    excerpt: Mapped[str] = mapped_column(Text, nullable=False)
    plain_language_note: Mapped[str] = mapped_column(Text, nullable=False)
    plain_language_note_bn: Mapped[str] = mapped_column(Text, default="", nullable=False)
    keywords_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    source_url: Mapped[str] = mapped_column(String(500), nullable=False)
    source_publisher: Mapped[str] = mapped_column(String(220), nullable=False)
    source_status: Mapped[str] = mapped_column(String(80), default="admin_added_for_academic_demo", nullable=False)
    accessed_on: Mapped[str] = mapped_column(String(10), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )


class PasswordResetOTP(Base):
    """Hashed, expiring, single-use email OTP for account password recovery."""

    __tablename__ = "password_reset_otps"
    __table_args__ = (
        Index("ix_password_reset_email_created", "email", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    otp_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    failed_attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

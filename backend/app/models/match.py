from datetime import datetime, timezone
from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Match(Base):
    __tablename__ = "matches"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, index=True)
    external_id: Mapped[str | None] = mapped_column(String(128), unique=True, nullable=True)
    team_a: Mapped[str] = mapped_column(String(120), nullable=False)
    team_b: Mapped[str] = mapped_column(String(120), nullable=False)
    team_a_code: Mapped[str] = mapped_column(String(12), default="TMA", nullable=False)
    team_b_code: Mapped[str] = mapped_column(String(12), default="TMB", nullable=False)
    venue: Mapped[str] = mapped_column(String(200), nullable=False)
    tournament: Mapped[str] = mapped_column(String(160), nullable=False)
    format: Mapped[str] = mapped_column(String(32), default="T20", nullable=False)
    overs_limit: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="live", index=True, nullable=False)
    current_innings: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    target_runs: Mapped[int | None] = mapped_column(Integer, nullable=True)
    toss_info: Mapped[str | None] = mapped_column(String(255), nullable=True)
    result_text: Mapped[str | None] = mapped_column(String(255), nullable=True)
    playing_xi_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    start_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    innings_list = relationship(
        "Innings", back_populates="match", cascade="all, delete-orphan", order_by="Innings.innings_number"
    )
    balls = relationship("Ball", back_populates="match", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="match", cascade="all, delete-orphan")
    chat_messages = relationship("ChatMessage", back_populates="match", cascade="all, delete-orphan")

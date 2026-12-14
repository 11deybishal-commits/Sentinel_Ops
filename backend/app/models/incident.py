from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import String, Text, Integer
from app.models.base import Base


class Incident(Base):
    title: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(50), default="open", index=True)
    severity: Mapped[str] = mapped_column(String(50), default="medium", index=True)
    service: Mapped[str] = mapped_column(String(100), default="core-api", index=True)
    environment: Mapped[str] = mapped_column(String(32), default="PROD", index=True)
    assigned_to: Mapped[str | None] = mapped_column(String(120), nullable=True)
    confidence_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ai_analysis: Mapped[str | None] = mapped_column(Text, nullable=True)

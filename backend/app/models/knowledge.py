from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import String, Text, Integer
from app.models.base import Base


class KnowledgeDocument(Base):
    title: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(50), default="runbook", index=True)
    service: Mapped[str] = mapped_column(String(100), default="platform", index=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    size_bytes: Mapped[int] = mapped_column(Integer, default=0)
    chunk_count: Mapped[int] = mapped_column(Integer, default=1)

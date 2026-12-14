from pydantic import BaseModel, ConfigDict, field_serializer
from uuid import UUID
from datetime import datetime


def _ensure_utc_iso(v: datetime) -> str:
    iso = v.isoformat()
    if not iso.endswith("Z") and "+" not in iso and "-" not in iso[19:]:
        iso += "Z"
    return iso


class KnowledgeCreate(BaseModel):
    title: str
    category: str = "runbook"
    service: str = "platform"
    content: str
    filename: str | None = None


class KnowledgeResponse(BaseModel):
    id: UUID
    title: str
    category: str
    service: str
    content: str
    filename: str | None = None
    size_bytes: int
    chunk_count: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("created_at", "updated_at")
    def serialize_datetime(self, v: datetime, _info: object) -> str:
        return _ensure_utc_iso(v)


class KnowledgeSearchResult(BaseModel):
    doc_id: str
    title: str
    category: str
    service: str
    snippet: str
    score: float

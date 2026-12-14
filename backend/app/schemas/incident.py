from pydantic import BaseModel, ConfigDict, field_serializer
from uuid import UUID
from datetime import datetime


def _ensure_utc_iso(v: datetime) -> str:
    iso = v.isoformat()
    if not iso.endswith("Z") and "+" not in iso and "-" not in iso[19:]:
        iso += "Z"
    return iso


class IncidentBase(BaseModel):
    title: str
    description: str | None = None
    status: str = "open"
    severity: str = "medium"
    service: str = "core-api"
    environment: str = "PROD"
    assigned_to: str | None = None
    confidence_score: int | None = None
    ai_analysis: str | None = None


class IncidentCreate(BaseModel):
    title: str
    description: str | None = None
    severity: str = "medium"
    service: str = "core-api"
    environment: str = "PROD"
    assigned_to: str | None = None


class IncidentUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: str | None = None
    severity: str | None = None
    service: str | None = None
    environment: str | None = None
    assigned_to: str | None = None


class IncidentResponse(IncidentBase):
    id: UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("created_at", "updated_at")
    def serialize_datetime(self, v: datetime, _info: object) -> str:
        return _ensure_utc_iso(v)


class CopilotRequest(BaseModel):
    query: str
    service: str | None = None
    environment: str | None = None


class CopilotResponse(BaseModel):
    answer: str
    sources: list[dict]
    model: str

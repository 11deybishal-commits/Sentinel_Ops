from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.config import settings
from app.core.llm import get_llm_info
from app.core.security import create_access_token, verify_password, get_password_hash
from app.core.vectorstore import vector_store_manager
from app.db.session import get_db
from app.models.user import User
from app.models.incident import Incident
from app.models.knowledge import KnowledgeDocument
from app.schemas.token import Token
from app.schemas.user import UserCreate, UserResponse, UserUpdate, PasswordChange
from app.api.deps import get_current_active_user

router = APIRouter()


@router.post("/login", response_model=Token)
async def login_access_token(
    db: AsyncSession = Depends(get_db),
    form_data: OAuth2PasswordRequestForm = Depends(),
) -> dict:
    result = await db.execute(select(User).where(User.email == form_data.username.strip().lower()))
    user = result.scalars().first()

    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user account")

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {
        "access_token": create_access_token(user.id, expires_delta=access_token_expires),
        "token_type": "bearer",
    }


@router.post("/register", response_model=UserResponse)
async def register_user(
    user_in: UserCreate,
    db: AsyncSession = Depends(get_db),
) -> User:
    normalized_email = user_in.email.strip().lower()
    result = await db.execute(select(User).where(User.email == normalized_email))
    if result.scalars().first():
        raise HTTPException(
            status_code=400,
            detail="An account with this email already exists.",
        )

    user_obj = User(
        email=normalized_email,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name or normalized_email.split("@")[0].title(),
    )
    db.add(user_obj)
    await db.commit()
    await db.refresh(user_obj)
    return user_obj


@router.get("/me", response_model=UserResponse)
async def read_user_me(
    current_user: User = Depends(get_current_active_user),
) -> User:
    return current_user


@router.patch("/me", response_model=UserResponse)
async def update_user_me(
    user_in: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> User:
    if user_in.full_name is not None:
        current_user.full_name = user_in.full_name.strip()
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.post("/change-password")
async def change_password(
    payload: PasswordChange,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict:
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(payload.new_password) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters")
    current_user.hashed_password = get_password_hash(payload.new_password)
    db.add(current_user)
    await db.commit()
    return {"status": "ok", "message": "Password updated successfully"}


@router.get("/system-status")
async def system_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict:
    llm_info = get_llm_info()
    incident_count = (await db.execute(select(func.count(Incident.id)))).scalar() or 0
    kb_count = (await db.execute(select(func.count(KnowledgeDocument.id)))).scalar() or 0
    return {
        "api_version": settings.VERSION,
        "database": {"engine": "SQLite (Async)", "status": "healthy"},
        "ai_engine": llm_info,
        "vector_index": {
            "engine": "Hybrid TF-IDF Local Index",
            "documents": vector_store_manager.count_documents(),
            "chunks": vector_store_manager.count_chunks(),
            "status": "ready",
        },
        "counts": {
            "incidents": incident_count,
            "knowledge_docs": kb_count,
        },
    }

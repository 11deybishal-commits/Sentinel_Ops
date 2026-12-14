from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.llm import get_llm_info
from app.api.v1.api import api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    from app.db.session import engine, AsyncSessionLocal
    from app.models.base import Base
    from app.models.user import User  # noqa: F401
    from app.models.incident import Incident  # noqa: F401
    from app.models.knowledge import KnowledgeDocument  # noqa: F401
    from app.db.seed import seed_database

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        await seed_database(session, seed_demo=settings.SEED_DEMO)

    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        openapi_url=f"{settings.API_V1_STR}/openapi.json",
        lifespan=lifespan,
    )

    cors_kwargs: dict = {
        "allow_origins": settings.CORS_ORIGINS_LIST,
        "allow_credentials": True,
        "allow_methods": ["*"],
        "allow_headers": ["*"],
    }
    if settings.ALLOW_VERCEL_PREVIEWS:
        cors_kwargs["allow_origin_regex"] = r"https://.*\.vercel\.app"

    app.add_middleware(CORSMiddleware, **cors_kwargs)

    @app.get("/health")
    async def health_check():
        return {
            "status": "ok",
            "version": settings.VERSION,
            "environment": settings.ENVIRONMENT,
            "ai_engine": get_llm_info(),
        }

    app.include_router(api_router, prefix=settings.API_V1_STR)
    return app


app = create_app()

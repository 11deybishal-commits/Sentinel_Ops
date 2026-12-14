from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import desc, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_active_user
from app.core.vectorstore import vector_store_manager
from app.db.session import get_db
from app.models.knowledge import KnowledgeDocument
from app.models.user import User
from app.schemas.knowledge import KnowledgeCreate, KnowledgeResponse, KnowledgeSearchResult

router = APIRouter()

ALLOWED_EXTENSIONS = {".md", ".txt", ".log", ".json", ".csv", ".yaml", ".yml"}


@router.get("/search", response_model=List[KnowledgeSearchResult])
async def search_knowledge(
    q: str = Query(..., min_length=1),
    limit: int = Query(default=6, ge=1, le=20),
    current_user: User = Depends(get_current_active_user),
) -> list[KnowledgeSearchResult]:
    hits = vector_store_manager.similarity_search(query=q, k=limit)
    results: list[KnowledgeSearchResult] = []
    for h in hits:
        meta = h.metadata or {}
        results.append(
            KnowledgeSearchResult(
                doc_id=str(meta.get("source_id") or meta.get("doc_id", "")),
                title=meta.get("title", "Untitled Document"),
                category=meta.get("type", "knowledge"),
                service=meta.get("service", "platform"),
                snippet=h.page_content[:260],
                score=h.score,
            )
        )
    return results


@router.get("/", response_model=List[KnowledgeResponse])
async def list_knowledge(
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> list[KnowledgeDocument]:
    stmt = select(KnowledgeDocument).order_by(desc(KnowledgeDocument.created_at))
    if category and category.lower() != "all":
        stmt = stmt.where(KnowledgeDocument.category == category.lower())
    if search and search.strip():
        q = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                KnowledgeDocument.title.ilike(q),
                KnowledgeDocument.content.ilike(q),
                KnowledgeDocument.service.ilike(q),
            )
        )
    result = await db.execute(stmt)
    return list(result.scalars().all())


@router.post("/", response_model=KnowledgeResponse, status_code=status.HTTP_201_CREATED)
async def create_knowledge(
    payload: KnowledgeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> KnowledgeDocument:
    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Document content cannot be empty")
    doc = KnowledgeDocument(
        title=payload.title.strip(),
        category=payload.category.lower(),
        service=payload.service.strip() or "platform",
        content=content,
        filename=payload.filename,
        size_bytes=len(content.encode("utf-8")),
        chunk_count=1,
    )
    db.add(doc)
    await db.flush()
    chunks = vector_store_manager.add_document(
        doc_id=f"kb:{doc.id}",
        text=content,
        metadata={
            "type": doc.category,
            "title": doc.title,
            "service": doc.service,
            "source_id": str(doc.id),
        },
    )
    doc.chunk_count = max(1, chunks)
    await db.commit()
    await db.refresh(doc)
    return doc


@router.post("/upload", response_model=KnowledgeResponse, status_code=status.HTTP_201_CREATED)
async def upload_knowledge_file(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    category: str = Form(default="runbook"),
    service: str = Form(default="platform"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> KnowledgeDocument:
    filename = file.filename or "document.txt"
    ext = ("." + filename.rsplit(".", 1)[-1].lower()) if "." in filename else ".txt"
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    raw = await file.read()
    if len(raw) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 2 MB limit")

    text = raw.decode("utf-8", errors="replace").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    doc_title = (title or "").strip() or filename.rsplit(".", 1)[0].replace("-", " ").replace("_", " ").title()
    doc = KnowledgeDocument(
        title=doc_title,
        category=category.lower(),
        service=service.strip() or "platform",
        content=text,
        filename=filename,
        size_bytes=len(raw),
        chunk_count=1,
    )
    db.add(doc)
    await db.flush()
    chunks = vector_store_manager.add_document(
        doc_id=f"kb:{doc.id}",
        text=text,
        metadata={
            "type": doc.category,
            "title": doc.title,
            "service": doc.service,
            "source_id": str(doc.id),
        },
    )
    doc.chunk_count = max(1, chunks)
    await db.commit()
    await db.refresh(doc)
    return doc


@router.delete("/{id}")
async def delete_knowledge(
    id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict:
    result = await db.execute(select(KnowledgeDocument).where(KnowledgeDocument.id == id))
    doc = result.scalars().first()
    if not doc:
        raise HTTPException(status_code=404, detail="Knowledge document not found")
    await db.delete(doc)
    await db.commit()
    vector_store_manager.delete_document(f"kb:{id}")
    return {"status": "deleted", "id": str(id)}

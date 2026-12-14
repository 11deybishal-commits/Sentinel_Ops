from langchain_core.tools import tool
from app.core.vectorstore import vector_store_manager


@tool
def search_similar_incidents(query: str, limit: int = 4) -> str:
    """
    Search the SentinelOps vector index for semantically similar past incidents,
    postmortems, runbooks, and SOPs to guide root-cause investigation.
    """
    results = vector_store_manager.similarity_search(query=query, k=limit)
    if not results:
        return "No similar historical incidents or runbooks found in the knowledge index."

    formatted: list[str] = []
    for idx, res in enumerate(results, start=1):
        meta = res.metadata or {}
        title = meta.get("title", "Untitled Record")
        kind = meta.get("type", "knowledge")
        service = meta.get("service", "platform")
        formatted.append(
            f"[{idx}] ({kind.upper()} | service={service} | relevance={res.score:.2f}) {title}\n"
            f"{res.page_content}"
        )
    return "\n\n".join(formatted)

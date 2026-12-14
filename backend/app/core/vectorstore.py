import json
import math
import re
import threading
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from app.core.config import settings

STOP_WORDS = {
    "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
    "have", "has", "had", "not", "but", "you", "your", "can", "will", "all",
    "into", "when", "then", "also", "more", "some", "been", "they", "them",
    "their", "there", "which", "would", "could", "should", "about", "after",
    "before", "during", "over", "under", "between", "through", "such", "than",
}


def _tokenize(text: str) -> list[str]:
    tokens = re.findall(r"[a-z0-9][a-z0-9_.\-]{1,}", (text or "").lower())
    return [t for t in tokens if t not in STOP_WORDS and len(t) > 1]


def _chunk_text(text: str, chunk_size: int = 900, overlap: int = 120) -> list[str]:
    cleaned = (text or "").strip()
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]
    chunks: list[str] = []
    start = 0
    while start < len(cleaned):
        end = start + chunk_size
        chunks.append(cleaned[start:end].strip())
        if end >= len(cleaned):
            break
        start = max(start + 1, end - overlap)
    return chunks


@dataclass
class SearchHit:
    page_content: str
    metadata: dict[str, Any]
    score: float


class VectorStoreManager:
    """
    Fast, zero-dependency persistent hybrid retrieval store (TF-IDF + BM25 cosine scoring).
    Indexes incidents and knowledge base documents instantaneously without heavy model downloads.
    """

    def __init__(self, index_path: str | None = None):
        self.index_path = Path(index_path or settings.VECTOR_INDEX_PATH)
        self._lock = threading.Lock()
        self._docs: list[dict[str, Any]] = []
        self._load()

    def _load(self) -> None:
        if self.index_path.exists():
            try:
                data = json.loads(self.index_path.read_text(encoding="utf-8"))
                if isinstance(data, list):
                    self._docs = data
                    return
            except (json.JSONDecodeError, OSError):
                pass
        self._docs = []

    def _save(self) -> None:
        self.index_path.parent.mkdir(parents=True, exist_ok=True)
        self.index_path.write_text(
            json.dumps(self._docs, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

    def add_document(
        self,
        doc_id: str,
        text: str,
        metadata: dict[str, Any] | None = None,
    ) -> int:
        chunks = _chunk_text(text)
        meta = dict(metadata or {})
        meta["doc_id"] = doc_id
        with self._lock:
            self._docs = [d for d in self._docs if d.get("doc_id") != doc_id]
            for idx, chunk in enumerate(chunks):
                self._docs.append(
                    {
                        "doc_id": doc_id,
                        "chunk_index": idx,
                        "content": chunk,
                        "metadata": meta,
                    }
                )
            self._save()
        return len(chunks)

    def delete_document(self, doc_id: str) -> None:
        with self._lock:
            before = len(self._docs)
            self._docs = [d for d in self._docs if d.get("doc_id") != doc_id]
            if len(self._docs) != before:
                self._save()

    def count_documents(self) -> int:
        with self._lock:
            return len({d.get("doc_id") for d in self._docs})

    def count_chunks(self) -> int:
        with self._lock:
            return len(self._docs)

    def similarity_search(
        self,
        query: str,
        k: int = 4,
        exclude_doc_id: str | None = None,
    ) -> list[SearchHit]:
        q_tokens = _tokenize(query)
        if not q_tokens:
            return []

        with self._lock:
            docs = [
                d for d in self._docs
                if not exclude_doc_id or d.get("doc_id") != exclude_doc_id
            ]

        if not docs:
            return []

        tokenized_docs = [_tokenize(d.get("content", "") + " " + str(d.get("metadata", {}).get("title", ""))) for d in docs]
        doc_count = len(tokenized_docs)
        df: Counter[str] = Counter()
        for tokens in tokenized_docs:
            for term in set(tokens):
                df[term] += 1

        q_counts = Counter(q_tokens)
        q_weights: dict[str, float] = {
            t: (1.0 + math.log(c)) * (math.log((doc_count + 1) / (df.get(t, 0) + 1)) + 1.0)
            for t, c in q_counts.items()
        }
        q_norm = math.sqrt(sum(v * v for v in q_weights.values())) or 1.0

        hits: list[SearchHit] = []
        for doc, tokens in zip(docs, tokenized_docs):
            if not tokens:
                continue
            d_counts = Counter(tokens)
            d_weights: dict[str, float] = {
                t: (1.0 + math.log(c)) * (math.log((doc_count + 1) / (df.get(t, 0) + 1)) + 1.0)
                for t, c in d_counts.items()
            }
            dot = sum(q_weights[t] * d_weights.get(t, 0.0) for t in q_weights)
            if dot <= 0:
                continue
            d_norm = math.sqrt(sum(v * v for v in d_weights.values())) or 1.0
            score = min(0.99, round(dot / (q_norm * d_norm), 4))
            hits.append(
                SearchHit(
                    page_content=doc["content"],
                    metadata=doc.get("metadata", {}),
                    score=score,
                )
            )

        hits.sort(key=lambda h: h.score, reverse=True)
        return hits[:k]


vector_store_manager = VectorStoreManager()

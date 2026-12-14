from typing import Any
from app.core.config import settings


def get_llm_info() -> dict[str, Any]:
    if settings.GEMINI_API_KEY:
        return {
            "provider": "Google Gemini",
            "model": settings.GEMINI_MODEL,
            "configured": True,
        }
    if settings.GROQ_API_KEY:
        return {
            "provider": "Groq Cloud",
            "model": "llama-3.3-70b-versatile",
            "configured": True,
        }
    return {
        "provider": "Not Configured",
        "model": "none",
        "configured": False,
    }


def extract_text_content(content: Any) -> str:
    """Normalize LangChain / Gemini message content (string or block list) to clean text."""
    if content is None:
        return ""
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict):
                text = item.get("text")
                if isinstance(text, str):
                    parts.append(text)
        return "\n".join(parts).strip()
    return str(content).strip()


def get_llm(temperature: float = 0.1):
    """Return the configured primary reasoning LLM (Gemini first, Groq fallback)."""
    if settings.GEMINI_API_KEY:
        from langchain_google_genai import ChatGoogleGenerativeAI

        return ChatGoogleGenerativeAI(
            google_api_key=settings.GEMINI_API_KEY,
            model=settings.GEMINI_MODEL,
            temperature=temperature,
            max_output_tokens=4096,
        )

    if settings.GROQ_API_KEY:
        from langchain_groq import ChatGroq

        return ChatGroq(
            api_key=settings.GROQ_API_KEY,
            model_name="llama-3.3-70b-versatile",
            temperature=temperature,
            max_tokens=4096,
            model_kwargs={"top_p": 0.9},
        )

    raise RuntimeError(
        "No LLM API key configured. Set GEMINI_API_KEY (or GROQ_API_KEY) in .env."
    )

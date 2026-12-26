"""Runtime settings for the course assistant (RAG).

Every value can be overridden with an environment variable of the same name
(for example ``RAG_MIN_SIMILARITY=0.55``) or in ``ai_service/.env``. Nothing in the
retrieval or refusal logic is tuned to a particular demo question: the thresholds
below are the only knobs, and they are read from the environment.
"""

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parent.parent / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Storage shared with the back end.
    database_url: str = Field(
        default="postgresql://postgres:postgres@localhost:5432/elearning",
        alias="DATABASE_URL",
    )
    material_storage_dir: str = Field(
        default=str(Path(__file__).resolve().parents[2] / "backend" / "uploads"),
        alias="MATERIAL_STORAGE_DIR",
    )

    # Embedding model (runs inside this service, never on an external API).
    embedding_model: str = Field(default="BAAI/bge-m3", alias="EMBEDDING_MODEL")
    embedding_device: str = Field(default="cpu", alias="EMBEDDING_DEVICE")
    embedding_batch_size: int = Field(default=8, alias="EMBEDDING_BATCH_SIZE")
    embedding_dimension: int = Field(default=1024, alias="EMBEDDING_DIMENSION")

    # Language model. Only "ollama" (local) is implemented this semester; the
    # provider field exists so a hosted API can be added without touching retrieval.
    llm_provider: str = Field(default="ollama", alias="LLM_PROVIDER")
    ollama_url: str = Field(default="http://localhost:11434", alias="OLLAMA_URL")
    llm_model: str = Field(default="qwen2.5:3b", alias="LLM_MODEL")
    llm_temperature: float = Field(default=0.1, alias="LLM_TEMPERATURE")
    llm_max_tokens: int = Field(default=512, alias="LLM_MAX_TOKENS")
    llm_context_tokens: int = Field(default=4096, alias="LLM_CONTEXT_TOKENS")
    llm_timeout_seconds: float = Field(default=180.0, alias="LLM_TIMEOUT_SECONDS")

    # Chunking.
    chunk_max_chars: int = Field(default=1200, alias="RAG_CHUNK_MAX_CHARS")
    chunk_overlap_chars: int = Field(default=150, alias="RAG_CHUNK_OVERLAP_CHARS")
    chunk_min_chars: int = Field(default=40, alias="RAG_CHUNK_MIN_CHARS")
    boilerplate_page_ratio: float = Field(default=0.6, alias="RAG_BOILERPLATE_PAGE_RATIO")

    # Retrieval and refusal.
    top_k: int = Field(default=5, alias="RAG_TOP_K")
    # Animated slides are exported as several consecutive pages with the same text. They
    # are merged into one passage with a page range, so copies do not use up the top_k
    # places. candidate_k is how many chunks are read from the database before merging.
    merge_duplicate_pages: bool = Field(default=True, alias="RAG_MERGE_DUPLICATE_PAGES")
    candidate_k: int = Field(default=40, alias="RAG_CANDIDATE_K")
    # Cosine similarity (1 - cosine distance) the best chunk must reach before the
    # language model is called at all. Below it the assistant refuses.
    min_similarity: float = Field(default=0.52, alias="RAG_MIN_SIMILARITY")
    # Chunks that pass the gate but fall far below the best one are dropped from the
    # prompt, so weakly related pages are not cited.
    relative_margin: float = Field(default=0.16, alias="RAG_RELATIVE_MARGIN")


@lru_cache
def get_settings() -> Settings:
    return Settings()

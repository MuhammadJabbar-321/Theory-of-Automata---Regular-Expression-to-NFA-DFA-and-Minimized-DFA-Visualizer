"""Pydantic request models (response bodies are plain JSON dicts built in services/serializers.py)."""
from pydantic import BaseModel, Field

from app.core.config import MAX_TEST_STRINGS


class StringsRequest(BaseModel):
    """Strings to test against the project's regular expression."""
    strings: list[str] = Field(default_factory=list, max_length=MAX_TEST_STRINGS)


class CheckRequest(BaseModel):
    expression: str = Field(..., description="Text typed into the search bar")

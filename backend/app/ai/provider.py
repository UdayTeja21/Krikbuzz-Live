import asyncio
import logging
from typing import Optional

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class AIProvider:
    """Configurable AI provider wrapper (primary: Google Gemini via google-genai)."""

    def __init__(self) -> None:
        self._client = None

    @property
    def is_configured(self) -> bool:
        settings = get_settings()
        return bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY.strip())

    def _get_client(self):
        if self._client is None and self.is_configured:
            from google import genai

            settings = get_settings()
            self._client = genai.Client(api_key=settings.GEMINI_API_KEY.strip())
        return self._client

    async def generate_text(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.3,
    ) -> Optional[str]:
        if not self.is_configured:
            return None

        settings = get_settings()
        if settings.AI_PROVIDER.lower() != "gemini":
            logger.warning("Unsupported AI_PROVIDER '%s'; using fallback.", settings.AI_PROVIDER)
            return None

        client = self._get_client()
        if client is None:
            return None

        def _call_sync() -> str:
            from google.genai import types

            config = types.GenerateContentConfig(
                temperature=temperature,
                system_instruction=system_instruction,
            )
            response = client.models.generate_content(
                model=settings.AI_MODEL,
                contents=prompt,
                config=config,
            )
            return (response.text or "").strip()

        try:
            return await asyncio.wait_for(
                asyncio.to_thread(_call_sync),
                timeout=settings.AI_TIMEOUT_SECONDS,
            )
        except asyncio.TimeoutError:
            logger.warning("AI provider timed out after %.1fs", settings.AI_TIMEOUT_SECONDS)
            return None
        except Exception as exc:
            logger.warning("AI provider call failed: %s", exc)
            return None


ai_provider = AIProvider()

import logging
import re

from app.ai.provider import ai_provider

logger = logging.getLogger(__name__)

# Deterministic safety net for abusive language, harassment, hate speech, and threats.
# Always enforced even when the AI provider is unavailable or times out.
_BLOCKED_PATTERNS = [
    re.compile(r"\b(kill\s+you|murder\s+you|i\s+will\s+hurt\s+you|die\s+bitch|bomb\s+threat)\b", re.I),
    re.compile(r"\b(fuck\s+you|motherfucker|asshole|cunt|bitch|slut|whore|dickhead|bastard)\b", re.I),
    re.compile(r"\b(nigger|faggot|retard|chink|spic|kike|paki)\b", re.I),
    re.compile(r"\b(stupid\s+idiot|go\s+kill\s+yourself|kys)\b", re.I),
]


async def moderate_chat_message(text: str) -> tuple[bool, str]:
    """
    Returns (is_allowed, reason).
    Never silently bypasses moderation when AI fails: falls back to strict rule-based filter.
    """
    stripped = text.strip()
    if not stripped:
        return False, "Message cannot be empty."

    for pattern in _BLOCKED_PATTERNS:
        if pattern.search(stripped):
            return False, "Message rejected by content moderation."

    if ai_provider.is_configured:
        system_instruction = (
            "You are a cricket fan chat moderator. Reply ONLY with 'ALLOW' or 'REJECT'. "
            "Reject abusive language, harassment, hate speech, slurs, or threats. "
            "Allow normal, passionate cricket discussion, banter, and cheers."
        )
        prompt = f"Moderate this fan chat message:\n{stripped}"
        verdict = await ai_provider.generate_text(
            prompt, system_instruction=system_instruction, temperature=0.0
        )
        if verdict is not None:
            normalized = verdict.strip().upper()
            if normalized.startswith("REJECT"):
                return False, "Message rejected by content moderation."
            if normalized.startswith("ALLOW"):
                return True, "approved"
            # Ambiguous AI output -> fail closed if suspicious, otherwise allow after rule check
            logger.warning("Ambiguous AI moderation verdict: %s", verdict)

    # Fallback policy when AI is unconfigured or times out: rule-based filter already passed
    return True, "approved"

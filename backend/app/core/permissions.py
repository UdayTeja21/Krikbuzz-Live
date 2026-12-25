from enum import Enum
from fastapi import HTTPException, status


class UserRole(str, Enum):
    FAN = "fan"
    ADMIN = "admin"


def require_role(user_role: str, required_role: UserRole) -> None:
    if user_role != required_role.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions for this operation.",
        )

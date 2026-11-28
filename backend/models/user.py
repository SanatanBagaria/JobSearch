"""
User Model & Authentication Helpers
Provides dataclass schema, password hashing with bcrypt, and serialization.
"""

from dataclasses import dataclass, asdict, field
from datetime import datetime
from typing import Optional, Dict, Any
import bcrypt


@dataclass
class User:
    id: str
    name: str
    email: str
    password_hash: Optional[str] = None
    role: str = "Software Engineer"
    yoe: float = 3.0
    education: str = ""
    location: str = "Bengaluru, IN"
    target_lpa: str = "24 - 40 LPA"
    notice_days: int = 30
    skills: list = field(default_factory=list)
    auth_method: str = "JWT Bearer (HS256 + bcrypt)"
    created_at: str = field(default_factory=lambda: datetime.utcnow().isoformat())

    @staticmethod
    def hash_password(password: str) -> str:
        """Hash a plaintext password using bcrypt with automated salt generation."""
        salt = bcrypt.gensalt(rounds=12)
        return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

    @staticmethod
    def verify_password(password: str, hashed: Optional[str]) -> bool:
        """Verify password against stored bcrypt hash."""
        if not hashed:
            return False
        try:
            return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
        except Exception:
            return False

    def to_dict(self, include_sensitive: bool = False) -> Dict[str, Any]:
        """Convert to JSON-serializable dictionary, stripping password hash by default."""
        data = asdict(self)
        if not include_sensitive:
            data.pop("password_hash", None)
        return data

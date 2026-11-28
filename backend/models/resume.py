"""
Resume Model
Dataclass representing candidate resume profiles stored in the vault.
"""

from dataclasses import dataclass, asdict, field
from datetime import date
from typing import List, Dict, Any


@dataclass
class Resume:
    id: str
    user_id: str
    label: str
    filename: str
    track: str = "Backend SDE"
    yoe: float = 2.0
    is_primary: bool = False
    updated_at: str = field(default_factory=lambda: date.today().isoformat())
    estimated_lpa: str = "20 - 36 LPA"
    education: str = "Engineering Graduate"
    skills: List[str] = field(default_factory=list)
    suggested_roles: List[str] = field(default_factory=list)
    highlights: List[str] = field(default_factory=list)
    raw_text: str = ""
    original_parsed: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        """Convert to camelCase/standard format expected by frontend client."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "label": self.label,
            "filename": self.filename,
            "track": self.track,
            "yoe": self.yoe,
            "isPrimary": self.is_primary,
            "updatedAt": self.updated_at,
            "estimatedLpa": self.estimated_lpa,
            "education": self.education,
            "skills": self.skills,
            "suggestedRoles": self.suggested_roles,
            "highlights": self.highlights,
            "rawText": self.raw_text,
            "originalParsed": self.original_parsed
        }

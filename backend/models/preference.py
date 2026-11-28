"""
User Matching Preferences Model
Represents candidate filters, focus skills, CTC target, and location criteria.
"""

from dataclasses import dataclass, field
from typing import List, Dict, Any


@dataclass
class UserPreferences:
    user_id: str
    target_role: str = "ALL TRACKS"
    use_yoe_override: bool = True
    yoe_override: float = 3.0
    focus_skills: List[str] = field(default_factory=lambda: [
        "Python", "MongoDB", "React", "Docker", "System Design"
    ])
    min_lpa: int = 20
    target_lpa: int = 38
    prefer_esops: bool = True
    locations: List[str] = field(default_factory=lambda: [
        "Bengaluru", "Hyderabad", "Pune", "Mumbai", "Remote"
    ])
    work_modes: List[str] = field(default_factory=lambda: [
        "Remote", "Hybrid", "Onsite"
    ])
    notice_days: int = 30
    match_mode: str = "auto_best"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "user_id": self.user_id,
            "targetRole": self.target_role,
            "useYoeOverride": self.use_yoe_override,
            "yoeOverride": self.yoe_override,
            "focusSkills": self.focus_skills,
            "minLpa": self.min_lpa,
            "targetLpa": self.target_lpa,
            "preferEsops": self.prefer_esops,
            "locations": self.locations,
            "workModes": self.work_modes,
            "noticeDays": self.notice_days,
            "matchMode": self.match_mode
        }

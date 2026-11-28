"""
Job Opportunity Model
Dataclass representing curated and live aggregated job vacancies.
"""

from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional


@dataclass
class Job:
    id: str
    title: str
    company: str
    city: str = "Bengaluru"
    work_mode: str = "Hybrid"
    min_lpa: int = 18
    max_lpa: int = 35
    min_yoe: float = 2.0
    max_yoe: float = 6.0
    skills: List[str] = field(default_factory=list)
    description: str = ""
    apply_url: str = ""
    domain: str = "Engineering"
    source: str = "Google Jobs"
    notice_max_days: int = 30
    user_id: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "company": self.company,
            "city": self.city,
            "workMode": self.work_mode,
            "minLpa": self.min_lpa,
            "maxLpa": self.max_lpa,
            "minYoe": self.min_yoe,
            "maxYoe": self.max_yoe,
            "skills": self.skills,
            "description": self.description,
            "applyUrl": self.apply_url,
            "domain": self.domain,
            "source": self.source,
            "noticeMaxDays": self.notice_max_days,
            "user_id": self.user_id
        }

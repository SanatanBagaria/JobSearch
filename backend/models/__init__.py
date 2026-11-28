"""
Models Package
Exports dataclass schemas for User, Resume, Job, and UserPreferences.
"""

from .user import User
from .resume import Resume
from .job import Job
from .preference import UserPreferences

__all__ = ["User", "Resume", "Job", "UserPreferences"]

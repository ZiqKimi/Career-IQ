import re
from typing import Literal
from urllib.parse import quote_plus

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field


router = APIRouter()

TARGET_ROLES = {
    "Data Scientist": [
        {"skill_name": "Machine Learning", "required_level": 80, "criticality_weight": 0.95},
        {"skill_name": "Python", "required_level": 85, "criticality_weight": 0.9},
        {"skill_name": "SQL Advanced", "required_level": 85, "criticality_weight": 0.85},
        {"skill_name": "Statistics", "required_level": 75, "criticality_weight": 0.75},
        {"skill_name": "Data Visualization", "required_level": 75, "criticality_weight": 0.55},
        {"skill_name": "Communication", "required_level": 70, "criticality_weight": 0.4},
    ],
    "Data Analyst": [
        {"skill_name": "SQL", "required_level": 85, "criticality_weight": 0.9},
        {"skill_name": "Data Visualization", "required_level": 80, "criticality_weight": 0.8},
        {"skill_name": "Microsoft Excel", "required_level": 80, "criticality_weight": 0.75},
        {"skill_name": "Python", "required_level": 70, "criticality_weight": 0.55},
        {"skill_name": "Communication", "required_level": 70, "criticality_weight": 0.45},
    ],
    "ML Engineer": [
        {"skill_name": "Python", "required_level": 90, "criticality_weight": 0.95},
        {"skill_name": "Machine Learning", "required_level": 85, "criticality_weight": 0.95},
        {"skill_name": "PyTorch", "required_level": 75, "criticality_weight": 0.8},
        {"skill_name": "Docker", "required_level": 70, "criticality_weight": 0.65},
        {"skill_name": "SQL", "required_level": 70, "criticality_weight": 0.45},
    ],
    "Product Analyst": [
        {"skill_name": "SQL", "required_level": 80, "criticality_weight": 0.85},
        {"skill_name": "A/B Testing", "required_level": 75, "criticality_weight": 0.8},
        {"skill_name": "Data Visualization", "required_level": 75, "criticality_weight": 0.65},
        {"skill_name": "Statistics", "required_level": 70, "criticality_weight": 0.6},
        {"skill_name": "Communication", "required_level": 75, "criticality_weight": 0.5},
    ],
    "Data Engineer": [
        {"skill_name": "Python", "required_level": 85, "criticality_weight": 0.9},
        {"skill_name": "SQL Advanced", "required_level": 85, "criticality_weight": 0.9},
        {"skill_name": "ETL", "required_level": 80, "criticality_weight": 0.8},
        {"skill_name": "AWS", "required_level": 70, "criticality_weight": 0.65},
        {"skill_name": "Docker", "required_level": 65, "criticality_weight": 0.5},
    ],
    "Business Analyst": [
        {"skill_name": "Communication", "required_level": 85, "criticality_weight": 0.85},
        {"skill_name": "SQL", "required_level": 75, "criticality_weight": 0.65},
        {"skill_name": "Microsoft Excel", "required_level": 80, "criticality_weight": 0.7},
        {"skill_name": "Data Visualization", "required_level": 70, "criticality_weight": 0.5},
        {"skill_name": "Project Management", "required_level": 65, "criticality_weight": 0.45},
    ],
    "Software Engineer": [
        {"skill_name": "JavaScript", "required_level": 85, "criticality_weight": 0.85},
        {"skill_name": "React", "required_level": 80, "criticality_weight": 0.8},
        {"skill_name": "Git", "required_level": 75, "criticality_weight": 0.6},
        {"skill_name": "SQL", "required_level": 70, "criticality_weight": 0.5},
        {"skill_name": "Communication", "required_level": 70, "criticality_weight": 0.4},
    ],
}

SKILL_ALIASES = {
    "sql advanced": "sql",
    "microsoft excel": "excel",
    "excel sheets": "excel",
    "power bi": "power bi",
}


class SkillGapRequest(BaseModel):
    user_skills: list[str] = Field(default_factory=list)
    target_role: str


class LearningResource(BaseModel):
    title: str
    url: str


class SkillGapItem(BaseModel):
    skill_name: str
    current_level: int = Field(ge=0, le=100)
    required_level: int = Field(ge=0, le=100)
    priority: Literal["High", "Medium", "Low"]
    courses_available: int = Field(ge=5, le=20)
    learning_resources: list[LearningResource]


def normalize_skill(skill: str) -> str:
    normalized = re.sub(r"[^a-z0-9+#]+", " ", skill.casefold()).strip()
    return SKILL_ALIASES.get(normalized, normalized)


def estimate_current_level(skill_name: str) -> int:
    """Return a stable demo level from 40 to 70 for a skill present in the profile."""
    return 40 + sum(ord(char) for char in skill_name.casefold()) % 31


def calculate_skill_gaps(user_skills: list[str], target_role: str) -> list[SkillGapItem]:
    requirements = TARGET_ROLES.get(target_role)
    if requirements is None:
        raise ValueError(f"Unsupported target role: {target_role}")

    normalized_user_skills = {normalize_skill(skill) for skill in user_skills if skill.strip()}
    priorities = {"High": 0, "Medium": 1, "Low": 2}
    gaps = []

    for requirement in requirements:
        skill_name = requirement["skill_name"]
        has_skill = normalize_skill(skill_name) in normalized_user_skills
        current_level = estimate_current_level(skill_name) if has_skill else 0
        gap = requirement["required_level"] - current_level
        weight = requirement["criticality_weight"]

        if weight > 0.7 and gap > 20:
            priority = "High"
        elif weight > 0.4 or gap > 10:
            priority = "Medium"
        else:
            priority = "Low"

        course_seed = sum(ord(char) for char in skill_name.casefold())
        gaps.append(SkillGapItem(
            skill_name=skill_name,
            current_level=current_level,
            required_level=requirement["required_level"],
            priority=priority,
            courses_available=5 + course_seed % 16,
            learning_resources=[
                LearningResource(
                    title=f"{skill_name} courses on Coursera",
                    url=f"https://www.coursera.org/search?query={quote_plus(skill_name)}",
                ),
                LearningResource(
                    title=f"{skill_name} learning resources on Microsoft Learn",
                    url=f"https://learn.microsoft.com/en-us/search/?terms={quote_plus(skill_name)}",
                ),
            ],
        ))

    return sorted(
        gaps,
        key=lambda item: (priorities[item.priority], -(item.required_level - item.current_level)),
    )


@router.post("/api/skill-gap-analysis", response_model=list[SkillGapItem])
def skill_gap_analysis(request: SkillGapRequest) -> list[SkillGapItem]:
    try:
        return calculate_skill_gaps(request.user_skills, request.target_role)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

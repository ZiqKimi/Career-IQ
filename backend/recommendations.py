import re
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

router = APIRouter()


class UserProfile(BaseModel):
    skills: list[str] = Field(default_factory=list, description="Skills extracted from the user's resume")


class Job(BaseModel):
    job_id: str
    title: str
    company: str
    source: Literal["Hiredly", "Foundit"]
    location: str
    salary: str
    required_skills: list[str]
    description: str
    job_type: str
    job_url: str | None = None
    date_posted: str | None = None


class ScoredJob(Job):
    match_score: float = Field(ge=0, le=100)
    weighted_skill_score: float = Field(ge=0, le=100)
    cosine_similarity: float = Field(ge=0, le=100)


class RecommendJobsResponse(BaseModel):
    jobs: list[ScoredJob]
    employability_score: float = Field(ge=0, le=100)
    weighted_skill_score: float = Field(ge=0, le=100)
    cosine_similarity: float = Field(ge=0, le=100)
    hiredly_count: int
    foundit_count: int
    source_warning: str | None = None


ROLE_SKILL_WEIGHTS = {
    "data analyst": {
        "python": 0.35, "sql": 0.25, "power bi": 0.15, "tableau": 0.15,
        "data visualization": 0.15, "excel": 0.1, "statistics": 0.1,
    },
    "data scientist": {
        "python": 0.3, "machine learning": 0.25, "statistics": 0.2,
        "pandas": 0.15, "sql": 0.1, "scikit-learn": 0.1,
    },
    "data engineer": {
        "python": 0.3, "sql": 0.25, "etl": 0.2, "aws": 0.15,
        "spark": 0.15, "postgresql": 0.1,
    },
    "it support": {
        "networking": 0.25, "troubleshooting": 0.25, "ticketing systems": 0.15,
        "windows server": 0.12, "active directory": 0.12, "remote support": 0.1,
    },
    "software engineer": {
        "javascript": 0.25, "typescript": 0.25, "react": 0.2,
        "java": 0.2, "git": 0.15, "rest api": 0.15,
    },
}
DEFAULT_SKILL_WEIGHT = 0.1
MAX_CORE_SKILLS = 5
FRESH_GRADUATE_BASELINE = 40.0
HYBRID_SCORE_WEIGHT = 0.6

SKILL_ALIASES = {
    "microsoft excel": "excel",
    "ms excel": "excel",
    "scikit learn": "scikit-learn",
    "powerbi": "power bi",
    "nodejs": "node.js",
}


def normalize_skill(skill: str) -> str:
    normalized = re.sub(r"\s+", " ", skill.casefold().strip())
    return SKILL_ALIASES.get(normalized, normalized)


def get_skill_weight(title: str, skill: str) -> float:
    normalized_title = title.casefold()
    for role, weights in ROLE_SKILL_WEIGHTS.items():
        if role in normalized_title:
            return weights.get(normalize_skill(skill), DEFAULT_SKILL_WEIGHT)
    return DEFAULT_SKILL_WEIGHT


def get_core_skills(job: Job) -> list[str]:
    return sorted(
        job.required_skills,
        key=lambda skill: get_skill_weight(job.title, skill),
        reverse=True,
    )[:MAX_CORE_SKILLS]


def calculate_weighted_skill_score(
    user_skills: list[str],
    job: Job,
) -> float:
    user_terms = {normalize_skill(skill) for skill in user_skills if skill.strip()}
    core_skills = get_core_skills(job)
    if not user_terms or not core_skills:
        return 0.0

    total_weight = sum(get_skill_weight(job.title, skill) for skill in core_skills)
    matched_weight = sum(
        get_skill_weight(job.title, skill)
        for skill in core_skills
        if normalize_skill(skill) in user_terms
    )
    return matched_weight / total_weight if total_weight else 0.0


def calculate_employability_score(
    weighted_skill_score: float,
    cosine_similarity_score: float,
) -> float:
    hybrid_match_percentage = (
        (0.6 * weighted_skill_score) + (0.4 * cosine_similarity_score)
    ) * 100
    return FRESH_GRADUATE_BASELINE + (
        hybrid_match_percentage * HYBRID_SCORE_WEIGHT
    )


def score_jobs(user_skills: list[str], jobs: list[Job]) -> list[ScoredJob]:
    normalized_skills = sorted({
        normalize_skill(skill)
        for skill in user_skills
        if skill.strip()
    })
    profile_text = " ".join(normalized_skills)
    if profile_text:
        core_skills_by_job = [get_core_skills(job) for job in jobs]
        vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            stop_words="english",
            token_pattern=r"(?u)\b\w+\b",
        )
        vectors = vectorizer.fit_transform(
            [
                profile_text,
                *(
                    " ".join(sorted(normalize_skill(skill) for skill in skills))
                    for skills in core_skills_by_job
                ),
            ]
        )
        similarities = cosine_similarity(vectors[0:1], vectors[1:]).flatten()
    else:
        similarities = [0.0] * len(jobs)

    scored_jobs = []
    for job, similarity in zip(jobs, similarities):
        weighted_score = calculate_weighted_skill_score(user_skills, job)
        similarity_score = float(similarity)
        final_score = calculate_employability_score(
            weighted_score,
            similarity_score,
        )
        scored_jobs.append(ScoredJob(
            **job.model_dump(),
            match_score=round(final_score, 2),
            weighted_skill_score=round(weighted_score * 100, 2),
            cosine_similarity=round(similarity_score * 100, 2),
        ))
    return scored_jobs


@router.post("/api/recommend-jobs", response_model=RecommendJobsResponse)
def recommend_jobs(profile: UserProfile) -> RecommendJobsResponse:
    from foundit_jobs import get_foundit_jobs
    from hiredly_jobs import get_hiredly_jobs

    hiredly_jobs, hiredly_warning = get_hiredly_jobs()
    foundit_jobs, foundit_warning = get_foundit_jobs()
    source_warnings = [warning for warning in (hiredly_warning, foundit_warning) if warning]
    ranked_jobs = score_jobs(profile.skills, [*hiredly_jobs, *foundit_jobs])
    ranked_jobs.sort(key=lambda job: job.match_score, reverse=True)
    top_matches = ranked_jobs[:5]
    employability_score = (
        sum(job.match_score for job in top_matches) / len(top_matches)
        if top_matches else FRESH_GRADUATE_BASELINE
    )
    weighted_skill_score = (
        sum(job.weighted_skill_score for job in top_matches) / len(top_matches)
        if top_matches else 0.0
    )
    cosine_score = (
        sum(job.cosine_similarity for job in top_matches) / len(top_matches)
        if top_matches else 0.0
    )
    return RecommendJobsResponse(
        jobs=ranked_jobs,
        employability_score=round(employability_score, 2),
        weighted_skill_score=round(weighted_skill_score, 2),
        cosine_similarity=round(cosine_score, 2),
        hiredly_count=len(hiredly_jobs),
        foundit_count=len(foundit_jobs),
        source_warning=" ".join(source_warnings) or None,
    )

import re
from urllib.parse import unquote, urlparse

from recommendations import Job


IT_ROLE_PATTERN = re.compile(
    r"\b(?:"
    r"it|information technology|software|developer|programmer|"
    r"data (?:analyst|engineer|scientist|architect|specialist)|"
    r"cyber(?:security)?|network|cloud|devops|database|"
    r"systems? (?:administrator|analyst|engineer|developer)|"
    r"technical support|application support|help ?desk|web|mobile|"
    r"artificial intelligence|ai|machine learning|"
    r"qa engineer|test engineer|security engineer|"
    r"technology (?:engineer|architect|specialist|consultant)|solution architect|"
    r"technical consultant|support engineer|infrastructure"
    r")\b",
    re.IGNORECASE,
)
NON_IT_ROLE_PATTERN = re.compile(
    r"\b(?:sales|business development|recruit(?:er|ment)?|"
    r"talent acquisition|content|marketing)\b",
    re.IGNORECASE,
)


def is_it_job(job: Job) -> bool:
    return bool(IT_ROLE_PATTERN.search(job.title)) and not NON_IT_ROLE_PATTERN.search(job.title)


def is_likely_it_job_url(url: str) -> bool:
    path = unquote(urlparse(url).path)
    return bool(IT_ROLE_PATTERN.search(path.replace("-", " ").replace("_", " ")))

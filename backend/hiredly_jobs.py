import json
import hashlib
import logging
import re
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html import unescape
from html.parser import HTMLParser
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from xml.etree import ElementTree

from recommendations import Job
from it_job_filter import is_it_job, is_likely_it_job_url


logger = logging.getLogger(__name__)

SITEMAP_URL = "https://my.hiredly.com/sitemap-jobs.xml"
SITE_HOST = "my.hiredly.com"
MAX_LISTINGS = 50
MAX_CANDIDATE_PAGES = 750
FETCH_BATCH_SIZE = 32
MAX_SITEMAP_BYTES = 32 * 1024 * 1024
MAX_JOB_PAGE_BYTES = 2 * 1024 * 1024
CACHE_SECONDS = 30 * 60
REQUEST_TIMEOUT_SECONDS = 10
USER_AGENT = "Career-IQ/1.0 (public Malaysia job sitemap reader)"

_cache_lock = threading.Lock()
_cached_jobs: list[Job] = []
_cache_updated_at = 0.0


class _TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []

    def handle_data(self, data: str) -> None:
        self.parts.append(data)


def _plain_text(value: Any) -> str:
    if not isinstance(value, str):
        return ""
    parser = _TextExtractor()
    parser.feed(value)
    return " ".join(unescape(" ".join(parser.parts)).split())


def _job_postings(value: Any):
    if isinstance(value, list):
        for entry in value:
            yield from _job_postings(entry)
    elif isinstance(value, dict):
        types = value.get("@type", [])
        if isinstance(types, str):
            types = [types]
        if not isinstance(types, list):
            types = []
        if "JobPosting" in types:
            yield value
        for key in ("@graph", "mainEntity"):
            if key in value:
                yield from _job_postings(value[key])


def _find_job_posting(page_html: str) -> dict[str, Any] | None:
    for match in re.finditer(
        r"<script\b([^>]*)>(.*?)</script\s*>",
        page_html,
        flags=re.IGNORECASE | re.DOTALL,
    ):
        if not re.search(r'type\s*=\s*["\']application/ld\+json["\']', match.group(1), re.I):
            continue
        try:
            structured_data = json.loads(match.group(2))
        except json.JSONDecodeError:
            continue
        posting = next(_job_postings(structured_data), None)
        if posting:
            return posting
    return None


def _first_location(value: Any) -> dict[str, Any]:
    if isinstance(value, list):
        for location in value:
            result = _first_location(location)
            if result:
                return result
    elif isinstance(value, dict):
        address = value.get("address", {})
        if isinstance(address, dict):
            return address
    return {}


def _salary_text(value: Any) -> str:
    if not isinstance(value, dict):
        return ""
    currency = value.get("currency", "")
    salary_value = value.get("value", {})
    if isinstance(salary_value, (int, float, str)):
        amount = str(salary_value)
    elif isinstance(salary_value, dict):
        minimum = salary_value.get("minValue")
        maximum = salary_value.get("maxValue")
        if minimum is not None and maximum is not None:
            amount = f"{minimum:g}–{maximum:g}" if isinstance(minimum, (int, float)) and isinstance(maximum, (int, float)) else f"{minimum}–{maximum}"
        else:
            amount = str(minimum if minimum is not None else maximum or "")
        unit = salary_value.get("unitText")
        if amount and unit:
            amount = f"{amount} / {str(unit).lower()}"
    else:
        return ""
    return f"{currency} {amount}".strip()


def _job_from_posting(posting: dict[str, Any], url: str) -> Job | None:
    title = _plain_text(posting.get("title"))
    organization = posting.get("hiringOrganization", {})
    company = _plain_text(organization.get("name")) if isinstance(organization, dict) else ""
    if not title or not company:
        return None

    address = _first_location(posting.get("jobLocation"))
    country = address.get("addressCountry")
    if isinstance(country, dict):
        country = country.get("name") or country.get("@id")
    if country and str(country).casefold() not in {"my", "malaysia"}:
        return None
    location = ", ".join(
        str(part).strip()
        for part in (
            address.get("addressLocality"),
            address.get("addressRegion"),
            address.get("addressCountry"),
        )
        if part and not isinstance(part, dict)
    ) or "Malaysia"

    skills = posting.get("skills", [])
    if isinstance(skills, str):
        required_skills = [skill.strip() for skill in re.split(r"[,;\n]", skills) if skill.strip()]
    elif isinstance(skills, list):
        required_skills = [_plain_text(skill) for skill in skills if _plain_text(skill)]
    else:
        required_skills = []

    employment_type = posting.get("employmentType", "")
    if isinstance(employment_type, list):
        employment_type = ", ".join(str(value) for value in employment_type)
    job_type = {
        "FULL_TIME": "Full-time",
        "PART_TIME": "Part-time",
        "CONTRACTOR": "Contract",
        "TEMPORARY": "Temporary",
        "INTERN": "Internship",
    }.get(str(employment_type).upper(), str(employment_type).replace("_", " ").title() or "Not specified")

    description = _plain_text(posting.get("description"))[:2000]
    date_posted = str(posting.get("datePosted", ""))[:10] or None
    return Job(
        job_id=f"hiredly-{hashlib.sha256(url.encode('utf-8')).hexdigest()[:16]}",
        title=title,
        company=company,
        source="Hiredly",
        location=location,
        salary=_salary_text(posting.get("baseSalary")),
        required_skills=required_skills,
        description=description,
        job_type=job_type,
        job_url=url,
        date_posted=date_posted,
    )


def parse_job_page(page_html: str, url: str) -> Job | None:
    parsed_url = urlparse(url)
    if parsed_url.scheme != "https" or parsed_url.hostname != SITE_HOST or not parsed_url.path.startswith("/jobs/jobs-malaysia-"):
        return None
    posting = _find_job_posting(page_html)
    if not posting:
        return None
    valid_through = posting.get("validThrough")
    if isinstance(valid_through, str):
        try:
            expiry = datetime.fromisoformat(valid_through.replace("Z", "+00:00"))
            if expiry.tzinfo is None:
                expiry = expiry.replace(tzinfo=timezone.utc)
            if expiry < datetime.now(timezone.utc):
                return None
        except ValueError:
            logger.info("Ignoring unparseable Hiredly job expiry %r", valid_through)
    return _job_from_posting(posting, url)


def _fetch_text(url: str, max_bytes: int) -> str:
    request = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xml"})
    with urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
        content = response.read(max_bytes + 1)
    if len(content) > max_bytes:
        raise ValueError(f"Response exceeded the {max_bytes}-byte limit")
    return content.decode("utf-8", errors="replace")


def _sitemap_job_urls(sitemap: str) -> list[str]:
    root = ElementTree.fromstring(sitemap)
    urls: list[str] = []
    for element in root.iter():
        if element.tag.rsplit("}", 1)[-1] != "loc" or not element.text:
            continue
        url = element.text.strip()
        parsed_url = urlparse(url)
        if (
            parsed_url.scheme == "https"
            and parsed_url.hostname == SITE_HOST
            and parsed_url.path.startswith("/jobs/jobs-malaysia-")
        ):
            urls.append(url)
            if len(urls) == MAX_CANDIDATE_PAGES:
                break
    return sorted(urls, key=lambda url: not is_likely_it_job_url(url))


def _fetch_job_page(url: str) -> Job | None:
    try:
        return parse_job_page(_fetch_text(url, MAX_JOB_PAGE_BYTES), url)
    except (HTTPError, URLError, TimeoutError, OSError, ValueError) as error:
        logger.warning("Unable to read Hiredly listing %s: %s", url, error)
        return None


def _crawl_hiredly() -> list[Job]:
    sitemap = _fetch_text(SITEMAP_URL, MAX_SITEMAP_BYTES)
    urls = _sitemap_job_urls(sitemap)
    jobs: list[Job] = []
    with ThreadPoolExecutor(max_workers=8) as executor:
        for start in range(0, len(urls), FETCH_BATCH_SIZE):
            batch_jobs = executor.map(_fetch_job_page, urls[start:start + FETCH_BATCH_SIZE])
            jobs.extend(job for job in batch_jobs if job and is_it_job(job))
            if len(jobs) >= MAX_LISTINGS:
                break
    unique_jobs = {job.job_url: job for job in jobs}
    return list(unique_jobs.values())[:MAX_LISTINGS]


def get_hiredly_jobs() -> tuple[list[Job], str | None]:
    global _cached_jobs, _cache_updated_at

    if _cached_jobs and datetime.now().timestamp() - _cache_updated_at < CACHE_SECONDS:
        return list(_cached_jobs), None

    with _cache_lock:
        if _cached_jobs and datetime.now().timestamp() - _cache_updated_at < CACHE_SECONDS:
            return list(_cached_jobs), None
        try:
            fresh_jobs = _crawl_hiredly()
        except (HTTPError, URLError, TimeoutError, OSError, ValueError, ElementTree.ParseError) as error:
            logger.warning("Hiredly public listings could not be refreshed: %s", error)
            if _cached_jobs:
                return list(_cached_jobs), "Hiredly refresh failed; showing the last cached listings."
            return [], "Hiredly listings are temporarily unavailable."

        if not fresh_jobs:
            message = "Hiredly sitemap returned no readable current job listings."
            if _cached_jobs:
                return list(_cached_jobs), message + " Showing the last cached listings."
            return [], message

        _cached_jobs = fresh_jobs
        _cache_updated_at = datetime.now().timestamp()
        return list(_cached_jobs), None

import re
from pathlib import Path

import docx2txt
from pdfminer.high_level import extract_text


SKILLS = (
    "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "Go", "Rust",
    "HTML", "CSS", "SQL", "NoSQL", "R", "MATLAB", "Bash", "React", "Next.js",
    "Angular", "Vue.js", "Node.js", "Express.js", "FastAPI", "Django", "Flask",
    "Spring Boot", ".NET", "REST API", "GraphQL", "PostgreSQL", "MySQL", "SQLite",
    "MongoDB", "Redis", "Firebase", "AWS", "Azure", "Google Cloud", "Docker",
    "Kubernetes", "Terraform", "Git", "Linux", "CI/CD", "Pandas", "NumPy",
    "scikit-learn", "TensorFlow", "PyTorch", "Machine Learning", "Deep Learning",
    "Natural Language Processing", "Data Analysis", "Data Visualization", "Statistics",
    "Tableau", "Power BI", "Excel", "A/B Testing", "Active Directory", "ETL",
    "Antivirus Management", "Azure AD", "BigQuery", "Google Analytics",
    "Google Sheets", "Hardware Maintenance", "Help Desk", "ITIL", "Looker Studio",
    "Microsoft 365", "Networking", "Office 365 Admin", "Printer Support",
    "Remote Support", "Snowflake", "Tailwind CSS", "TCP/IP", "Ticketing Systems",
    "Troubleshooting", "VPN", "Windows Server", "Agile", "Project Management",
)


def _read_resume_text(file_path):
    suffix = Path(file_path).suffix.lower()
    if suffix == ".pdf":
        return extract_text(file_path)
    if suffix == ".docx":
        return docx2txt.process(file_path)
    if suffix == ".txt":
        return Path(file_path).read_text(encoding="utf-8", errors="ignore")
    raise ValueError("Only PDF and DOCX files are supported")


def extract_resume_data(file_path):
    text = _read_resume_text(file_path)
    if not text or not text.strip():
        raise ValueError(
            "No readable text was found. If this is a scanned PDF, upload a text-based PDF or DOCX instead."
        )

    email_match = re.search(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+", text)
    phone_match = re.search(r"\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}", text)
    found_skills = [
        skill for skill in SKILLS
        if re.search(rf"(?<![\w]){re.escape(skill)}(?![\w])", text, re.IGNORECASE)
    ]

    return {
        "name": None,
        "email": email_match.group(0) if email_match else None,
        "mobile_number": phone_match.group(0) if phone_match else None,
        "skills": found_skills,
    }

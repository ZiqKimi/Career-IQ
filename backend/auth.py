import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterator
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, field_validator

router = APIRouter(prefix="/api/auth", tags=["authentication"])
bearer_scheme = HTTPBearer(auto_error=False)
PASSWORD_ITERATIONS = 310_000
SESSION_LIFETIME = timedelta(days=30)
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def database_path() -> Path:
    configured_path = os.getenv("CAREERIQ_DATABASE_PATH")
    return Path(configured_path) if configured_path else Path(__file__).with_name("careeriq.sqlite3")


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    path = database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def initialize_database() -> None:
    with get_connection() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS auth_sessions (
                token_hash TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_id
                ON auth_sessions(user_id);
            CREATE TABLE IF NOT EXISTS user_profiles (
                user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                personal_information TEXT NOT NULL,
                career_preferences TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_and_validate_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid email address")
        return normalized


class SignupRequest(Credentials):
    full_name: str = Field(min_length=1, max_length=100)

    @field_validator("full_name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Name cannot be empty")
        return normalized


class UserResponse(BaseModel):
    id: str
    full_name: str
    email: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class PersonalInformation(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=254)
    phone: str = Field(max_length=50)
    location: str = Field(max_length=200)
    degree: str = Field(max_length=200)
    university: str = Field(max_length=200)
    gradDate: str = Field(max_length=100)
    internshipRole: str = Field(max_length=200)
    internshipCompany: str = Field(max_length=200)
    internshipDuration: str = Field(max_length=100)


class CareerPreferences(BaseModel):
    targetRole: str = Field(max_length=200)
    industry: str = Field(max_length=200)
    location: str = Field(max_length=200)
    expectedSalary: str = Field(max_length=100)
    workArrangement: str = Field(max_length=100)
    openTo: str = Field(max_length=100)


class ProfileUpdate(BaseModel):
    personal_information: PersonalInformation
    career_preferences: CareerPreferences


class ProfileResponse(ProfileUpdate):
    pass


def default_profile(user: UserResponse) -> ProfileResponse:
    return ProfileResponse(
        personal_information=PersonalInformation(
            name=user.full_name,
            email=user.email,
            phone="",
            location="",
            degree="",
            university="",
            gradDate="",
            internshipRole="",
            internshipCompany="",
            internshipDuration="",
        ),
        career_preferences=CareerPreferences(
            targetRole="Data Scientist",
            industry="Technology / Fintech",
            location="Kuala Lumpur, MY",
            expectedSalary="MYR 5,000 – 7,000",
            workArrangement="Hybrid",
            openTo="Full-time · Contract",
        ),
    )


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    password_hash = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS
    )
    return f"{salt.hex()}:{password_hash.hex()}"


def verify_password(password: str, encoded_hash: str) -> bool:
    try:
        salt_hex, expected_hash = encoded_hash.split(":", 1)
        salt = bytes.fromhex(salt_hex)
        actual_hash = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS
        ).hex()
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(actual_hash, expected_hash)


def create_session(connection: sqlite3.Connection, user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    connection.execute(
        "INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
        (
            hashlib.sha256(token.encode("utf-8")).hexdigest(),
            user_id,
            (now + SESSION_LIFETIME).isoformat(),
            now.isoformat(),
        ),
    )
    return token


def build_auth_response(connection: sqlite3.Connection, user: sqlite3.Row) -> AuthResponse:
    return AuthResponse(
        access_token=create_session(connection, user["id"]),
        user=UserResponse(id=user["id"], full_name=user["full_name"], email=user["email"]),
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> UserResponse:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    token_hash = hashlib.sha256(credentials.credentials.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT users.id, users.full_name, users.email
            FROM auth_sessions
            JOIN users ON users.id = auth_sessions.user_id
            WHERE auth_sessions.token_hash = ? AND auth_sessions.expires_at > ?
            """,
            (token_hash, now),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session is invalid or expired")
    return UserResponse(id=row["id"], full_name=row["full_name"], email=row["email"])


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(request: SignupRequest) -> AuthResponse:
    user_id = str(uuid4())
    password_hash = hash_password(request.password)
    created_at = datetime.now(timezone.utc).isoformat()
    try:
        with get_connection() as connection:
            connection.execute(
                "INSERT INTO users (id, full_name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
                (user_id, request.full_name, request.email, password_hash, created_at),
            )
            user = connection.execute(
                "SELECT id, full_name, email FROM users WHERE id = ?", (user_id,)
            ).fetchone()
            return build_auth_response(connection, user)
    except sqlite3.IntegrityError as error:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists") from error


@router.post("/login", response_model=AuthResponse)
def login(request: Credentials) -> AuthResponse:
    with get_connection() as connection:
        user = connection.execute(
            "SELECT id, full_name, email, password_hash FROM users WHERE email = ?",
            (request.email,),
        ).fetchone()
        if user is None or not verify_password(request.password, user["password_hash"]):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
        return build_auth_response(connection, user)


@router.get("/me", response_model=UserResponse)
def get_me(user: UserResponse = Depends(get_current_user)) -> UserResponse:
    return user


@router.get("/profile", response_model=ProfileResponse)
def get_profile(user: UserResponse = Depends(get_current_user)) -> ProfileResponse:
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT personal_information, career_preferences
            FROM user_profiles
            WHERE user_id = ?
            """,
            (user.id,),
        ).fetchone()
    if row is None:
        return default_profile(user)
    return ProfileResponse(
        personal_information=PersonalInformation.model_validate(
            json.loads(row["personal_information"])
        ),
        career_preferences=CareerPreferences.model_validate(
            json.loads(row["career_preferences"])
        ),
    )


@router.put("/profile", response_model=ProfileResponse)
def update_profile(
    profile: ProfileUpdate,
    user: UserResponse = Depends(get_current_user),
) -> ProfileResponse:
    personal_information = profile.personal_information.model_dump()
    career_preferences = profile.career_preferences.model_dump()
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO user_profiles (
                user_id, personal_information, career_preferences, updated_at
            ) VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                personal_information = excluded.personal_information,
                career_preferences = excluded.career_preferences,
                updated_at = excluded.updated_at
            """,
            (
                user.id,
                json.dumps(personal_information),
                json.dumps(career_preferences),
                datetime.now(timezone.utc).isoformat(),
            ),
        )
    return ProfileResponse(
        personal_information=profile.personal_information,
        career_preferences=profile.career_preferences,
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    user: UserResponse = Depends(get_current_user),
) -> None:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    token_hash = hashlib.sha256(credentials.credentials.encode("utf-8")).hexdigest()
    with get_connection() as connection:
        connection.execute("DELETE FROM auth_sessions WHERE token_hash = ?", (token_hash,))

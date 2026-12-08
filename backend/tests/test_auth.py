import os
import tempfile
import unittest
from pathlib import Path

from fastapi import FastAPI
from fastapi.testclient import TestClient

from auth import initialize_database, router


class AuthenticationApiTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.previous_database_path = os.environ.get("CAREERIQ_DATABASE_PATH")
        os.environ["CAREERIQ_DATABASE_PATH"] = str(Path(self.temp_dir.name) / "users.sqlite3")
        initialize_database()
        self.app = FastAPI()
        self.app.include_router(router)
        self.client = TestClient(self.app)
        self.client.__enter__()

    def tearDown(self):
        self.client.__exit__(None, None, None)
        if self.previous_database_path is None:
            os.environ.pop("CAREERIQ_DATABASE_PATH", None)
        else:
            os.environ["CAREERIQ_DATABASE_PATH"] = self.previous_database_path
        self.temp_dir.cleanup()

    def test_signup_login_current_user_and_logout(self):
        signup = self.client.post(
            "/api/auth/signup",
            json={"full_name": "Ada Lovelace", "email": " ADA@example.com ", "password": "correct horse"},
        )
        self.assertEqual(signup.status_code, 201)
        signup_body = signup.json()
        self.assertEqual(signup_body["user"]["email"], "ada@example.com")
        token = signup_body["access_token"]

        current_user = self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(current_user.status_code, 200)
        self.assertEqual(current_user.json()["full_name"], "Ada Lovelace")

        duplicate = self.client.post(
            "/api/auth/signup",
            json={"full_name": "Another Name", "email": "ada@example.com", "password": "correct horse"},
        )
        self.assertEqual(duplicate.status_code, 409)

        bad_login = self.client.post(
            "/api/auth/login", json={"email": "ada@example.com", "password": "incorrect password"}
        )
        self.assertEqual(bad_login.status_code, 401)

        login = self.client.post(
            "/api/auth/login", json={"email": "ADA@example.com", "password": "correct horse"}
        )
        self.assertEqual(login.status_code, 200)
        login_token = login.json()["access_token"]
        self.assertNotEqual(token, login_token)

        logged_out = self.client.post(
            "/api/auth/logout", headers={"Authorization": f"Bearer {token}"}
        )
        self.assertEqual(logged_out.status_code, 204)
        invalidated_session = self.client.get(
            "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
        )
        self.assertEqual(invalidated_session.status_code, 401)

    def test_rejects_short_password_and_requires_session(self):
        signup = self.client.post(
            "/api/auth/signup",
            json={"full_name": "Ada", "email": "ada@example.com", "password": "short"},
        )
        self.assertEqual(signup.status_code, 422)
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)

    def test_profile_is_saved_per_user_and_restored_after_login(self):
        signup = self.client.post(
            "/api/auth/signup",
            json={"full_name": "Ada Lovelace", "email": "ada@example.com", "password": "correct horse"},
        )
        self.assertEqual(signup.status_code, 201)
        first_token = signup.json()["access_token"]
        headers = {"Authorization": f"Bearer {first_token}"}

        initial_profile = self.client.get("/api/auth/profile", headers=headers)
        self.assertEqual(initial_profile.status_code, 200)
        self.assertEqual(initial_profile.json()["personal_information"]["name"], "Ada Lovelace")

        profile = {
            "personal_information": {
                "name": "Ada Byron",
                "email": "ada.byron@example.com",
                "phone": "+44 20 1234 5678",
                "location": "London",
                "degree": "Mathematics",
                "university": "University of London",
                "gradDate": "1843",
                "internshipRole": "Analyst",
                "internshipCompany": "Analytical Engine",
                "internshipDuration": "1842–1843",
            },
            "career_preferences": {
                "targetRole": "Software Engineer",
                "industry": "Technology",
                "location": "Remote",
                "expectedSalary": "GBP 80,000",
                "workArrangement": "Remote",
                "openTo": "Full-time",
            },
        }
        saved = self.client.put("/api/auth/profile", headers=headers, json=profile)
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.json(), profile)

        self.assertEqual(self.client.post("/api/auth/logout", headers=headers).status_code, 204)
        login = self.client.post(
            "/api/auth/login",
            json={"email": "ada@example.com", "password": "correct horse"},
        )
        self.assertEqual(login.status_code, 200)
        new_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        restored = self.client.get("/api/auth/profile", headers=new_headers)
        self.assertEqual(restored.status_code, 200)
        self.assertEqual(restored.json(), profile)


if __name__ == "__main__":
    unittest.main()

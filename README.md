
  # Career Recommendation Platform (Copy)

  This is a code bundle for Career Recommendation Platform (Copy). The original project is available at https://www.figma.com/design/6whmea6XOoVqq260qDffD9/Career-Recommendation-Platform--Copy-.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.

  ## Running the resume parser API

  Create and activate a virtual environment, then install the Python dependencies into it:

  ```bash
  python3 -m venv .venv
  source .venv/bin/activate
  python -m pip install -r backend/requirements.txt
  ```

  Start the API using that same activated environment with `python backend/main.py`. Open `http://localhost:8000/` to check that it is running, or `http://localhost:8000/docs` to try the resume parser endpoint.

  If port 8000 is already in use, start the API on another port with `PORT=8001 python backend/main.py`.

  Resume parsing accepts text-based PDF, DOCX, and TXT files up to 5 MB. Scanned PDFs without an embedded text layer need to be converted to text or uploaded as DOCX/TXT first.

  ## User accounts

  CareerIQ supports email and password signup, login, session restoration, and logout through the API. User records and hashed passwords are stored in `backend/careeriq.sqlite3` by default; the database is created automatically when the API starts. Set `CAREERIQ_DATABASE_PATH` to use a different SQLite file. Passwords are never stored in plain text, and login sessions expire after 30 days.

  The account endpoints are `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, and `POST /api/auth/logout`. Signup requires a name, a valid email address, and a password of at least 8 characters. The authenticated `GET /api/auth/profile` and `PUT /api/auth/profile` endpoints load and save personal information and career preferences for the current user. Run the backend before using the sign-in page.

  ## Recommendation engine

  The Job Matches view sends the extracted or manually entered profile skills to `POST /api/recommend-jobs`. The endpoint scores up to 50 IT-related public Hiredly Malaysia listings and 50 IT-related Foundit Malaysia listings using 60% role-weighted skill coverage and 40% TF-IDF cosine similarity between the profile skills and the five highest-weighted required skills for each job. Each match score adds a 40-point fresh-graduate baseline to 60% of the hybrid match percentage. Hiredly listings are discovered through its public jobs sitemap; Foundit listings use its public active-jobs sitemap. Both feeds are parsed from structured `JobPosting` data, filtered by IT-related job titles, refreshed every 30 minutes, and linked to their original job pages. The response includes per-source listing counts and any source warnings, the two score components, and an employability score defined as the average match score of the top five listings.

  Skill gap analysis is available at `POST /api/skill-gap-analysis`; provide `user_skills` and a `target_role` to receive required skills, gap priorities, available learning-course counts, and learning-resource links.
  
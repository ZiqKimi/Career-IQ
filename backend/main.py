from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from auth import initialize_database, router as auth_router
from recommendations import router as recommendation_router
from skill_gap import router as skill_gap_router

import logging
import os
import tempfile

app = FastAPI()
logger = logging.getLogger(__name__)
MAX_RESUME_SIZE = 5 * 1024 * 1024

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(recommendation_router)
app.include_router(skill_gap_router)
app.include_router(auth_router)


@app.on_event("startup")
async def startup():
    initialize_database()



@app.get("/")
async def health_check():
    return {
        "status": "ok",
        "message": "Resume parser API is running.",
        "docs": "/docs",
        "parse_resume": "/api/parse-resume",
    }


@app.post("/api/parse-resume")
async def parse_resume(file: UploadFile = File(...)):
    filename = file.filename or ""
    suffix = os.path.splitext(filename)[1].lower()
    if suffix not in (".pdf", ".docx", ".txt"):
        raise HTTPException(status_code=400, detail="Only PDF, DOCX, or TXT files are supported")

    contents = await file.read(MAX_RESUME_SIZE + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="The uploaded resume is empty")
    if len(contents) > MAX_RESUME_SIZE:
        raise HTTPException(status_code=413, detail="Resume files must be 5 MB or smaller")

    temp_file_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as buffer:
            temp_file_path = buffer.name
            buffer.write(contents)

        from resume_parser import extract_resume_data
        data = extract_resume_data(temp_file_path)

        return {
            "skills": data["skills"],
            "name": data["name"],
            "email": data["email"],
            "phone": data["mobile_number"],
        }
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except Exception as e:
        logger.exception("Failed to parse uploaded resume %r", filename)
        raise HTTPException(
            status_code=422,
            detail="Unable to read this resume. Check that it is a valid, text-readable PDF, DOCX, or TXT file.",
        ) from e
    finally:
        if temp_file_path and os.path.exists(temp_file_path):
            os.remove(temp_file_path)

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)

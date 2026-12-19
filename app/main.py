from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.database import Base, engine
from app.models import Document, Chunk
from app.routes.documents import router as documents_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="notesmeAI",
    description="AI-powered knowledge assistant",
    version="0.1.0"
)

BASE_DIR = Path(__file__).resolve().parent

app.mount(
    "/static",
    StaticFiles(directory=str(BASE_DIR / "static")),
    name="static"
)

templates = Jinja2Templates(
    directory=str(BASE_DIR / "templates")
)

app.include_router(
    documents_router,
    prefix="/documents",
    tags=["Documents"]
)


@app.get("/")
def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html"
    )


@app.get("/health")
def health():
    return {"status": "healthy"}
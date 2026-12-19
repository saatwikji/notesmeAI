from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from uuid import uuid4
from google.genai.errors import APIError
from app.services.notes import generate_notes
from app.services.extractor import extract_pdf
from app.services.chunker import chunk_pages
from app.services.embeddings import generate_embeddings
from app.services.retrieval import create_index, search_chunks
from app.services.storage import (
    save_document,
    get_document,
    list_documents,
    delete_document
)
from app.services.llm import generate_answer
from app.services.diagrams import generate_diagram
from app.services.analytics import analyze_document
from fastapi.responses import FileResponse
from app.services.storage import get_pdf_path


router = APIRouter()


@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):

    if not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported"
        )

    content = await file.read(10 * 1024 * 1024 + 1)

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Maximum file size is 10 MB"
        )

    try:
        pages = extract_pdf(content)
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read PDF"
        )

    chunks = chunk_pages(pages)

    if not chunks:
        raise HTTPException(
            status_code=400,
            detail="No extractable text found"
        )

    embeddings = generate_embeddings(chunks)
    index = create_index(embeddings)

    document_id = str(uuid4())

    save_document(
    document_id,
    file.filename,
    len(pages),
    chunks,
    index,
    file_bytes=content
)

    return {
        "document_id": document_id,
        "filename": file.filename,
        "total_pages": len(pages),
        "total_chunks": len(chunks),
        "embeddings_shape": list(embeddings.shape)
    }


class SearchRequest(BaseModel):
    document_id: str
    query: str


@router.post("/search")
def search_document(request: SearchRequest):

    document = get_document(request.document_id)

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    results = search_chunks(
        request.query,
        document["index"],
        document["chunks"],
        top_k=3
    )

    return {
        "query": request.query,
        "results": results
    }


@router.post("/chat")
def chat_document(request: SearchRequest):

    document = get_document(request.document_id)

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    results = search_chunks(
        request.query,
        document["index"],
        document["chunks"],
        top_k=5
    )

    try:
        answer = generate_answer(request.query, results)

    except (APIError, OSError):
        raise HTTPException(
            status_code=502,
            detail="Unable to generate an answer"
        )

    return {
        "document_id": request.document_id,
        "query": request.query,
        "answer": answer,
        "sources": results
    }

@router.get("/list")
def get_documents():

    return {
        "documents": list_documents()
    }


@router.delete("/{document_id}")
def remove_document(document_id: str):

    if not delete_document(document_id):
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    return {
        "message": "Document deleted successfully",
        "document_id": document_id
    }

@router.post("/{document_id}/notes")
def create_notes(document_id: str):

    document = get_document(document_id)

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    try:
        notes = generate_notes(document["chunks"])

    except (APIError, OSError) as e:

        print(f"Error type: {type(e).__name__}", flush=True)
        print(f"Notes generation failed: {e}", flush=True)

        raise HTTPException(
            status_code=502,
            detail="Unable to generate notes"
        )

    return {
        "document_id": document_id,
        "filename": document["filename"],
        "notes": notes
    }

@router.post("/diagram")
def create_diagram(request: SearchRequest):

    document = get_document(request.document_id)

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    results = search_chunks(
        request.query,
        document["index"],
        document["chunks"],
        top_k=5
    )

    try:
        diagram = generate_diagram(
            request.query,
            results
        )

    except (APIError, OSError):
        raise HTTPException(
            status_code=502,
            detail="Unable to generate diagram"
        )

    return {
        "document_id": request.document_id,
        "query": request.query,
        "diagram": diagram,
        "sources": results
    }

@router.get("/{document_id}/analytics")
def document_analytics(document_id: str):

    document = get_document(document_id)

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    analytics = analyze_document(
        document["chunks"],
        document["total_pages"]
    )

    return {
        "document_id": document_id,
        "filename": document["filename"],
        "analytics": analytics
    }

@router.get("/{document_id}/pdf")
def view_pdf(document_id: str):

    pdf_path = get_pdf_path(document_id)

    if pdf_path is None:
        raise HTTPException(
            status_code=404,
            detail="Original PDF not found"
        )

    return FileResponse(
        path=pdf_path,
        media_type="application/pdf",
        content_disposition_type="inline"
    )
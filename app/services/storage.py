from pathlib import Path
import faiss

from app.database import SessionLocal, STORAGE_DIR
from app.models import Document, Chunk

INDEX_DIR = STORAGE_DIR / "indexes"
INDEX_DIR.mkdir(parents=True, exist_ok=True)
PDF_DIR = STORAGE_DIR / "pdfs"
PDF_DIR.mkdir(parents=True, exist_ok=True)


def save_document(
    document_id,
    filename,
    total_pages,
    chunks,
    index,
    file_bytes=None
):

    index_path = INDEX_DIR / f"{document_id}.faiss"
    pdf_path = PDF_DIR / f"{document_id}.pdf"

    try:

        faiss.write_index(index, str(index_path))

        if file_bytes is not None:
            pdf_path.write_bytes(file_bytes)

        with SessionLocal() as db:

            document = Document(
                id=document_id,
                filename=filename,
                total_pages=total_pages,
                total_chunks=len(chunks),
                index_path=index_path.name
            )

            db.add(document)

            for chunk in chunks:

                db.add(Chunk(
                    document_id=document_id,
                    chunk_id=chunk["chunk_id"],
                    page_number=chunk["page_number"],
                    text=chunk["text"],
                    word_count=chunk["word_count"]
                ))

            db.commit()

    except Exception:

        index_path.unlink(missing_ok=True)
        pdf_path.unlink(missing_ok=True)

        raise

def get_document(document_id):

    with SessionLocal() as db:

        document = db.get(Document, document_id)

        if document is None:
            return None

        rows = (
            db.query(Chunk)
            .filter(Chunk.document_id == document_id)
            .order_by(Chunk.chunk_id)
            .all()
        )

        chunks = [
            {
                "chunk_id": row.chunk_id,
                "page_number": row.page_number,
                "text": row.text,
                "word_count": row.word_count
            }
            for row in rows
        ]

        index = faiss.read_index(
            str(INDEX_DIR / document.index_path)
        )

        return {
            "filename": document.filename,
            "total_pages": document.total_pages,
            "chunks": chunks,
            "index": index
        }

def list_documents():

    with SessionLocal() as db:

        rows = (
            db.query(Document)
            .order_by(Document.created_at.desc())
            .all()
        )

        return [
            {
                "document_id": row.id,
                "filename": row.filename,
                "total_pages": row.total_pages,
                "total_chunks": row.total_chunks,
                "created_at": row.created_at.isoformat()
            }
            for row in rows
        ]


def delete_document(document_id):

    with SessionLocal() as db:

        document = db.get(Document, document_id)

        if document is None:
            return False

        index_path = INDEX_DIR / document.index_path
        pdf_path = PDF_DIR / f"{document_id}.pdf"

        db.delete(document)
        db.commit()

        index_path.unlink(missing_ok=True)
        pdf_path.unlink(missing_ok=True)

        return True

def get_pdf_path(document_id):

    with SessionLocal() as db:

        document = db.get(Document, document_id)

        if document is None:
            return None

        pdf_path = PDF_DIR / f"{document_id}.pdf"

        if not pdf_path.is_file():
            return None

        return pdf_path
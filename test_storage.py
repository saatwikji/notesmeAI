from uuid import uuid4

from app.services.embeddings import generate_embeddings
from app.services.retrieval import create_index, search_chunks
from app.services.storage import save_document, get_document

chunks = [
    {
        "chunk_id": 0,
        "page_number": 1,
        "text": "Cloud storage provides remote access.",
        "word_count": 6
    },
    {
        "chunk_id": 1,
        "page_number": 2,
        "text": "Python is a programming language.",
        "word_count": 5
    }
]

embeddings = generate_embeddings(chunks)
index = create_index(embeddings)

document_id = str(uuid4())

save_document(
    document_id,
    "test.pdf",
    2,
    chunks,
    index
)

document = get_document(document_id)

print("Document ID:", document_id)
print("Filename:", document["filename"])

results = search_chunks(
    "What is cloud storage?",
    document["index"],
    document["chunks"]
)

print(results)
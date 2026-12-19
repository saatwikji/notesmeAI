from app.services.embeddings import generate_embeddings
from app.services.retrieval import create_index, search_chunks

chunks = [
    {
        "chunk_id": 0,
        "page_number": 1,
        "text": "Cloud storage allows remote data access."
    },
    {
        "chunk_id": 1,
        "page_number": 2,
        "text": "Python is a programming language."
    },
    {
        "chunk_id": 2,
        "page_number": 3,
        "text": "Cloud computing provides scalable infrastructure."
    }
]

embeddings = generate_embeddings(chunks)
index = create_index(embeddings)

results = search_chunks(
    "How can I store data online?",
    index,
    chunks,
    top_k=3
)

for result in results:
    print(result)
import faiss
import numpy as np
from app.services.embeddings import embed_query


def create_index(embeddings):
    embeddings = np.asarray(embeddings, dtype=np.float32)

    dimension = embeddings.shape[1]
    index = faiss.IndexFlatIP(dimension)

    index.add(embeddings)

    return index


def search_chunks(query, index, chunks, top_k=3):
    query_vector = embed_query(query)

    scores, indices = index.search(
        query_vector, min(top_k, len(chunks))
    )

    results = []

    for score, idx in zip(scores[0], indices[0]):
        if idx < 0:
            continue

        results.append({
            "chunk_id": chunks[idx]["chunk_id"],
            "page_number": chunks[idx]["page_number"],
            "text": chunks[idx]["text"],
            "similarity": float(score)
        })

    return results
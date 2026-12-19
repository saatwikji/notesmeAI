import re


def clean_text(text: str):
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def chunk_pages(pages, chunk_size=150, overlap=30):

    if chunk_size <= 0 or not 0 <= overlap < chunk_size:
        raise ValueError("Invalid chunk size or overlap")

    chunks = []
    chunk_id = 0

    for page in pages:

        text = clean_text(page["text"])
        words = text.split()

        start = 0

        while start < len(words):

            end = start + chunk_size
            chunk = " ".join(words[start:end])

            chunks.append({
                "chunk_id": chunk_id,
                "page_number": page["page_number"],
                "text": chunk,
                "word_count": len(words[start:end])
            })

            chunk_id += 1

            if end >= len(words):
                break

            start += chunk_size - overlap

    return chunks
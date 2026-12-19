import pymupdf


def extract_pdf(file_bytes: bytes):
    pages = []

    with pymupdf.open(
        stream=file_bytes,
        filetype="pdf"
    ) as document:

        for index, page in enumerate(document):
            text = page.get_text()

            pages.append({
                "page_number": index + 1,
                "text": text
            })

    return pages
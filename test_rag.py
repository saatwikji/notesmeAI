from app.services.llm import generate_answer

chunks = [
    {
        "page_number": 5,
        "text": "Cloud storage provides scalability, "
                "remote accessibility and cost savings."
    }
]

answer = generate_answer(
    "What are the benefits of cloud storage?",
    chunks
)

print(answer)
from app.services.embeddings import generate_embeddings

chunks = [
    {"text": "Cloud storage stores data on remote servers."},
    {"text": "Cloud computing provides scalable resources."},
    {"text": "Football is a popular sport."}
]

embeddings = generate_embeddings(chunks)

print("Shape:", embeddings.shape)
print("First embedding:", embeddings[0][:10])
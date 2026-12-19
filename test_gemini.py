from pathlib import Path
from dotenv import dotenv_values
from google import genai

env_path = Path(__file__).resolve().parent / ".env"

config = dotenv_values(env_path)

client = genai.Client(
    api_key=config.get("GEMINI_API_KEY")
)

response = client.models.generate_content(
    model=config.get("GEMINI_MODEL"),
    contents="Explain cloud storage in three bullet points."
)

print(response.text)
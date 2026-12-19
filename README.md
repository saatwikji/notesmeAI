# notesmeAI

**From documents to understanding.**

notesmeAI is an AI-powered study workspace that transforms PDF documents into structured study notes, contextual answers, informative diagrams, and document insights.

Built using Python, FastAPI, semantic search, and Retrieval-Augmented Generation (RAG).

## Features

- **Smart Notes:** Generate structured notes, definitions, key concepts, and potential exam questions.
- **AI Assistant:** Ask document-specific questions and receive answers with page references.
- **Diagram Generation:** Visualize concepts using AI-generated Mermaid diagrams.
- **PDF Reader:** Read, open, and download original documents.
- **Semantic Search:** Retrieve relevant content based on meaning rather than exact keyword matches.
- **Document Analytics:** Explore word counts, estimated reading time, and page-wise content distribution.
- **Persistent Library:** Manage documents across application restarts.
- **Light and Dark Mode:** Personalized study workspace.

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI, Uvicorn |
| Frontend | HTML, CSS, JavaScript, Jinja2 |
| PDF Processing | PyMuPDF |
| Embedding Model | all-MiniLM-L6-v2 |
| Vector Search | FAISS |
| Generative AI | Google Gemini |
| Database | SQLite, SQLAlchemy |
| Data Analytics | Pandas |
| Visualization | Mermaid.js, Chart.js |

## System Architecture

```mermaid
flowchart TD
    A[PDF Upload] --> B[Text Extraction]
    B --> C[Text Preprocessing and Chunking]
    C --> D[Sentence Transformer Embeddings]
    D --> E[FAISS Vector Index]
    C --> F[SQLite Database]
    A --> P[Local PDF Storage]
    G[User Query] --> H[Query Embedding]
    H --> E
    E --> I[Relevant Document Chunks]
    F --> I
    I --> J[Gemini LLM]
    J --> K[Contextual Answer]
    J --> L[Mermaid Diagram]
    F --> M[Document Analytics]
    F --> N[Smart Notes Generation]
    P --> R[PDF Reader]
```

## How RAG Works

1. Extract text from uploaded PDF documents.
2. Divide extracted text into overlapping chunks.
3. Generate normalized 384-dimensional embeddings.
4. Store embeddings in a FAISS vector index.
5. Convert user queries into embeddings.
6. Retrieve relevant document chunks using similarity search.
7. Provide retrieved context to Gemini for grounded response generation.

## Project Structure

```text
notesmeAI/
├── app/
│   ├── routes/
│   │   └── documents.py
│   ├── services/
│   │   ├── extractor.py
│   │   ├── chunker.py
│   │   ├── embeddings.py
│   │   ├── retrieval.py
│   │   ├── llm.py
│   │   ├── storage.py
│   │   ├── notes.py
│   │   ├── diagrams.py
│   │   └── analytics.py
│   ├── static/
│   │   ├── css/
│   │   │   └── style.css
│   │   └── js/
│   │       └── app.js
│   ├── templates/
│   │   └── index.html
│   ├── database.py
│   ├── models.py
│   └── main.py
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/saatwikji/notesmeAI.git
cd notesmeAI
```

### 2. Create a virtual environment

Python 3.12 is recommended.

```bash
python -m venv venv
```

Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Linux/macOS:

```bash
source venv/bin/activate
```

### 3. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

Obtain your API key from [Google AI Studio](https://aistudio.google.com/apikey).

### 5. Start the application

```bash
python -m uvicorn app.main:app --reload
```

Open the application:

http://127.0.0.1:8000

Interactive API documentation:

http://127.0.0.1:8000/docs

The embedding model may be downloaded automatically on the first run.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Study workspace |
| GET | `/health` | Health check |
| POST | `/documents/upload` | Upload and index PDF |
| GET | `/documents/list` | List documents |
| POST | `/documents/search` | Semantic search |
| POST | `/documents/chat` | Document-based Q&A |
| POST | `/documents/diagram` | Generate diagram |
| POST | `/documents/{id}/notes` | Generate study notes |
| GET | `/documents/{id}/analytics` | Document statistics |
| GET | `/documents/{id}/pdf` | Retrieve original PDF |
| DELETE | `/documents/{id}` | Delete document |

## Engineering Concepts

- Retrieval-Augmented Generation
- Natural Language Processing
- Vector embeddings and cosine similarity
- REST API development
- Relational database management
- Prompt engineering
- Document processing pipelines
- Error handling and API retry mechanisms
- Responsive frontend development

## Privacy and Limitations

- Original PDFs, embeddings, and database files are stored locally.
- Document content is transmitted to Gemini when using generative AI features.
- API credentials and local document storage are excluded from version control.
- Currently supports text-based PDFs up to 10 MB.
- Scanned PDFs requiring OCR are not supported.
- AI-generated answers and citations may require verification.
- Overlapping chunks may inflate document word counts.
- Internet connectivity is required for Gemini and CDN-hosted frontend libraries.
- Designed as a local, single-user application without authentication.

## Future Improvements

- OCR support for scanned documents.
- Multi-document retrieval.
- Conversational memory.
- Exportable study notes.
- Flashcards and automated quizzes.
- User authentication and cloud deployment.

## Developer

**Saatwik Kamavisdar**

Artificial Intelligence undergraduate | Python | AI/ML | Generative AI

GitHub: [saatwikji](https://github.com/saatwikji)

---

**notesmeAI — Learn smarter, not harder.**
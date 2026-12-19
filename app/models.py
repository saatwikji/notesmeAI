from datetime import datetime, timezone

from sqlalchemy import (
    Column, String, Integer, Text,
    ForeignKey, DateTime
)
from sqlalchemy.orm import relationship

from app.database import Base


class Document(Base):

    __tablename__ = "documents"

    id = Column(String, primary_key=True)
    filename = Column(String, nullable=False)
    total_pages = Column(Integer, nullable=False)
    total_chunks = Column(Integer, nullable=False)
    index_path = Column(String, nullable=False)

    created_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc)
    )

    chunks = relationship(
        "Chunk",
        back_populates="document",
        cascade="all, delete-orphan"
    )


class Chunk(Base):

    __tablename__ = "chunks"

    id = Column(Integer, primary_key=True, autoincrement=True)

    document_id = Column(
        String,
        ForeignKey("documents.id"),
        nullable=False
    )

    chunk_id = Column(Integer, nullable=False)
    page_number = Column(Integer, nullable=False)
    text = Column(Text, nullable=False)
    word_count = Column(Integer, nullable=False)

    document = relationship(
        "Document",
        back_populates="chunks"
    )
from __future__ import annotations

from contextlib import asynccontextmanager

import re

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field, field_validator

# Import models before create_all so every table is registered on Base.metadata.
from app import models as _models
from app.admin import ensure_environment_admin, router as admin_router
from app.chatbot import router as chatbot_router
from app.auth import router as auth_router
from app.database import Base, SessionLocal, engine, get_db
from app.documents import router as documents_router
from app.history import router as history_router
from app.lawyer_directory import router as lawyer_router, seed_demo_lawyers
from app.retrieval import load_sources, retrieve_passages
from app.voice import router as voice_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    # Seed fictional demo profiles only. No real lawyer identity or credential is implied.
    with SessionLocal() as db:
        seed_demo_lawyers(db)
        ensure_environment_admin(db)
    yield


app = FastAPI(
    title="Legal Copilot API",
    description="Bangladesh-focused legal information and document assistance academic prototype.",
    version="0.6.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(lawyer_router)
app.include_router(history_router)
app.include_router(documents_router)
app.include_router(admin_router)
app.include_router(chatbot_router)
app.include_router(voice_router)


DISCLAIMER = (
    "This is general legal information for learning, not legal advice. "
    "The source text and its current applicability should be checked with a qualified legal professional."
)


class LegalQuestionRequest(BaseModel):
    question: str = Field(
        min_length=5,
        max_length=1000,
        description="Legal question in English or Bangla",
    )

    @field_validator("question", mode="before")
    @classmethod
    def trim_question(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


@app.get("/")
async def root():
    return {
        "message": "Legal Copilot backend is running.",
        "version": "0.6.0",
    }


@app.get("/api/health")
async def health_check(db: Session = Depends(get_db)):
    return {
        "status": "ok",
        "project": "Legal Copilot",
        "version": "0.6.0",
        "message": "Backend connection successful.",
        "knowledge_base_chunks": len(load_sources(db=db)),
    }


@app.get("/api/sources")
async def list_sources(db: Session = Depends(get_db)):
    """List built-in and administrator-added source metadata."""
    chunks = load_sources(db=db)

    return {
        "count": len(chunks),
        "sources": [
            {
                "chunk_id": item["chunk_id"],
                "title": item["act_title"],
                "act_number": item["act_number"],
                "section": item["section"],
                "section_title": item["section_title"],
                "source_url": item["source_url"],
                "source_status": item["source_status"],
            }
            for item in chunks
        ],
    }


@app.post("/api/questions/ask")
async def ask_legal_question(request: LegalQuestionRequest, db: Session = Depends(get_db)):
    bangla_question = bool(re.search(r"[\u0980-\u09FF]", request.question))
    passages = retrieve_passages(request.question, top_k=4, db=db)

    if not passages:
        return {
            "status": "insufficient_source",
            "question": request.question,
            "answer": None,
            "answer_type": None,
            "message": (
                "বর্তমান demo knowledge base-এ এই প্রশ্নের জন্য যথেষ্ট প্রাসঙ্গিক উৎস নেই। কোনো আইনি উত্তর তৈরি করা হয়নি।"
                if bangla_question else
                "The current demo knowledge base does not contain a sufficiently relevant source for this question. "
                "No legal answer was generated. Try a question about leases, rental agreements, lease registration, "
                "lease duration or lessor/lessee responsibilities."
            ),
            "language": "bn" if bangla_question else "en",
            "retrieval": {
                "method": "keyword_overlap",
                "matched_chunks": 0,
            },
            "sources": [],
            "disclaimer": DISCLAIMER,
            "limitations": [
                "The knowledge base is a small demonstration corpus, not a complete Bangladesh legal database.",
                "The system uses keyword retrieval, not embedding/vector search.",
                "No LLM-generated answer is used in this prototype.",
            ],
        }

    answer = "\n\n".join(
        f"{item['section']} — {(item.get('plain_language_note_bn') or item['plain_language_note']) if bangla_question else item['plain_language_note']}"
        for item in passages
    )

    sources = [
        {
            "chunk_id": item["chunk_id"],
            "title": item["act_title"],
            "act_number": item["act_number"],
            "section": item["section"],
            "section_title": item["section_title"],
            "excerpt": item["excerpt"],
            "source_url": item["source_url"],
            "source_publisher": item["source_publisher"],
            "relevance_score": item["relevance_score"],
            "matched_terms": item["matched_terms"],
            "source_status": item["source_status"],
            "accessed_on": item["accessed_on"],
        }
        for item in passages
    ]

    return {
        "status": "grounded_prototype",
        "question": request.question,
        "answer": answer,
        "answer_type": "curated_source_summary_bn_not_ai_generated" if bangla_question else "curated_source_summary_not_ai_generated",
        "language": "bn" if bangla_question else "en",
        "retrieval": {
            "method": "keyword_overlap",
            "matched_chunks": len(passages),
        },
        "sources": sources,
        "disclaimer": DISCLAIMER,
        "limitations": [
            "This demonstration uses simple keyword retrieval, not embedding/vector search.",
            "The answer consists of curated plain-language notes attached to retrieved passages; an LLM answer-generation component is not integrated.",
            "The knowledge base covers selected lease provisions only, not all Bangladesh laws or all tenancy issues.",
            "Bangla question matching and responses use a small curated vocabulary and stored Bangla notes; this is not machine translation or an LLM.",
        ],
    }

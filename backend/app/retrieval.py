"""Transparent keyword retrieval for the Legal Copilot academic prototype.

This is a small lexical-retrieval demo, not embedding/vector RAG and not an LLM.
It returns curated passages from a small dataset with their stored source metadata.
"""
from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from unicodedata import normalize

from sqlalchemy import select
from sqlalchemy.orm import Session
from typing import Any

DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "legal_sources.json"
OFFICIAL_DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "bdlaws_official_index.jsonl"

STOP_WORDS = {
    "a", "an", "the", "and", "or", "but", "is", "are", "was", "were",
    "be", "been", "being", "what", "which", "who", "whom", "whose",
    "when", "where", "why", "how", "do", "does", "did", "can", "could",
    "should", "would", "will", "shall", "may", "might", "must", "to", "of",
    "in", "on", "at", "for", "from", "by", "with", "under", "about",
    "into", "as", "it", "this", "that", "these", "those", "i", "we", "you",
    "my", "our", "your", "bangladesh", "law", "laws", "act", "section",
    "please", "explain", "tell", "me", "rule", "rules",
}

BANGLA_QUERY_TERMS = {
    "ভাড়া": {"rent", "rental", "lease", "tenancy"},
    "ভাড়া": {"rent", "rental", "lease", "tenancy"},
    "বাড়িওয়ালা": {"landlord", "lessor", "lease"},
    "বাড়িওয়ালা": {"landlord", "lessor", "lease"},
    "মালিক": {"landlord", "lessor", "property"},
    "ভাড়াটিয়া": {"tenant", "lessee", "tenancy", "lease"},
    "ভাড়াটিয়া": {"tenant", "lessee", "tenancy", "lease"},
    "চুক্তি": {"agreement", "contract", "lease", "instrument"},
    "ইজারা": {"lease", "rental", "rent"},
    "নোটিশ": {"notice", "written", "terminate"},
    "বাতিল": {"terminate", "termination", "notice"},
    "শেষ": {"terminate", "termination", "end"},
    "উচ্ছেদ": {"terminate", "termination", "notice"},
    "দিন": {"duration", "notice", "month"},
    "মাস": {"duration", "month", "term"},
    "বছর": {"duration", "year", "term"},
    "নিবন্ধন": {"register", "registered", "registration", "instrument"},
    "রেজিস্ট্রি": {"register", "registered", "registration", "instrument"},
    "দলিল": {"deed", "instrument", "document"},
    "জমি": {"property", "immovable"},
    "সম্পত্তি": {"property", "immovable"},
    "মেরামত": {"repair", "maintenance", "defect"},
    "দায়িত্ব": {"responsibility", "obligation", "liability"},
    "দায়িত্ব": {"responsibility", "obligation", "liability"},
    "অধিকার": {"rights", "liability"},
}

SINGULAR_MAP = {
    "agreements": "agreement", "contracts": "contract", "leases": "lease",
    "rentals": "rental", "tenants": "tenant", "landlords": "landlord",
    "tenancies": "tenancy", "obligations": "obligation", "requirements": "requirement",
    "registered": "register", "registration": "register", "registrations": "register",
    "durations": "duration", "notices": "notice", "parties": "party",
    "properties": "property", "defects": "defect", "purposes": "purpose",
}

# Expand common question words to terms used by the Acts.
SYNONYMS = {
    "rental": {"rental", "rent", "lease", "tenancy", "tenant", "landlord"},
    "rent": {"rent", "rental", "lease", "tenancy"},
    "tenant": {"tenant", "lessee", "tenancy", "lease"},
    "landlord": {"landlord", "lessor", "lease"},
    "agreement": {"agreement", "contract", "lease", "instrument"},
    "contract": {"contract", "agreement", "lease", "instrument"},
    "lease": {"lease", "rental", "rent", "tenancy", "agreement"},
    "written": {"written", "registered", "instrument", "document"},
    "register": {"register", "registered", "registration", "instrument"},
    "duration": {"duration", "term", "year", "month"},
    "notice": {"notice", "terminate", "termination", "quit"},
    "repair": {"repair", "defect", "maintenance"},
    "deposit": {"deposit", "rent", "premium"},
}


BANGLA_STOP_WORDS = {
    "আমি", "আমার", "আমরা", "আপনি", "তুমি", "কি", "কী", "কেন", "কিভাবে",
    "কীভাবে", "হবে", "হয়", "হয়", "আছে", "নেই", "জন্য", "থেকে", "দিয়ে",
    "দিয়ে", "একটি", "এবং", "অথবা", "এই", "সেই", "তা", "যে", "যা",
}


def tokenize(text: str) -> set[str]:
    normalized_text = normalize("NFKC", text.lower())
    words = re.findall(r"[a-z]+|[\u0980-\u09FF]+", normalized_text)
    result: set[str] = set()
    for word in words:
        normalized_word = SINGULAR_MAP.get(word, word)
        if len(normalized_word) > 1 and normalized_word not in STOP_WORDS and normalized_word not in BANGLA_STOP_WORDS:
            result.add(normalized_word)

    for bangla_term, related_terms in BANGLA_QUERY_TERMS.items():
        if bangla_term in normalized_text:
            result.update(related_terms)
    return result


@lru_cache(maxsize=2)
def _read_official_jsonl(path_string: str, modified_ns: int) -> tuple[dict[str, Any], ...]:
    """Read a local snapshot created by the bulk BDLaws ingestion script."""
    path = Path(path_string)
    records: list[dict[str, Any]] = []
    if not path.exists():
        return tuple()
    with path.open("r", encoding="utf-8") as file:
        for line in file:
            line = line.strip()
            if not line:
                continue
            try:
                item = json.loads(line)
            except json.JSONDecodeError:
                continue
            if isinstance(item, dict) and item.get("excerpt"):
                records.append(item)
    return tuple(records)


def expand_terms(terms: set[str]) -> set[str]:
    expanded = set(terms)
    for term in tuple(terms):
        expanded.update(SYNONYMS.get(term, set()))
    return expanded


def load_sources(path: Path | None = None, db: Session | None = None) -> list[dict[str, Any]]:
    source_path = path or DATA_PATH
    with source_path.open("r", encoding="utf-8") as file:
        payload = json.load(file)
    chunks = payload.get("chunks", [])

    # Bulk law corpus is downloaded locally by backend/scripts/ingest_bdlaws.py.
    # It is kept out of Git to avoid committing a large, stale legal snapshot.
    if OFFICIAL_DATA_PATH.exists():
        chunks.extend(
            _read_official_jsonl(
                str(OFFICIAL_DATA_PATH),
                OFFICIAL_DATA_PATH.stat().st_mtime_ns,
            )
        )

    if db is not None:
        # Import inside the function to avoid model/database import cycles.
        from app.models import AdminLegalSource

        managed_rows = db.scalars(
            select(AdminLegalSource).where(AdminLegalSource.is_active.is_(True))
        ).all()
        for row in managed_rows:
            try:
                keywords = json.loads(row.keywords_json)
            except (TypeError, json.JSONDecodeError):
                keywords = []
            chunks.append({
                "chunk_id": f"ADMIN-SOURCE-{row.id}",
                "source_id": f"ADMIN-SOURCE-{row.id}",
                "act_title": row.act_title,
                "act_number": row.act_number,
                "section": row.section,
                "section_title": row.section_title,
                "excerpt": row.excerpt,
                "plain_language_note": row.plain_language_note,
                "plain_language_note_bn": row.plain_language_note_bn,
                "keywords": keywords,
                "source_url": row.source_url,
                "source_publisher": row.source_publisher,
                "source_status": row.source_status,
                "accessed_on": row.accessed_on,
            })
    return chunks


def retrieve_passages(question: str, top_k: int = 3, path: Path | None = None, db: Session | None = None) -> list[dict[str, Any]]:
    """Rank source chunks using exact query terms plus controlled synonym matches.

    The score is a retrieval heuristic for an academic demo, not an accuracy score.
    Exact matches receive more weight than synonym-only matches so that a passage
    such as section 107 ranks above broadly related lease provisions for registration
    questions.
    """
    query_terms = tokenize(question)
    if not query_terms:
        return []

    ranked: list[dict[str, Any]] = []
    for chunk in load_sources(path, db=db):
        searchable = " ".join([
            chunk.get("act_title", ""),
            chunk.get("section_title", ""),
            chunk.get("excerpt", ""),
            " ".join(chunk.get("keywords", [])),
            chunk.get("plain_language_note", ""),
        ])
        source_terms = tokenize(searchable)
        exact_matches = query_terms.intersection(source_terms)
        synonym_matches: set[str] = set()
        for term in query_terms - exact_matches:
            if SYNONYMS.get(term, set()).intersection(source_terms):
                synonym_matches.add(term)

        weighted_score = (2 * len(exact_matches) + len(synonym_matches)) / (2 * len(query_terms))
        if weighted_score >= 0.30:
            result = dict(chunk)
            result["relevance_score"] = round(weighted_score, 3)
            result["matched_terms"] = sorted(exact_matches | synonym_matches)
            ranked.append(result)

    section_priority = {
        "Section 107": 1,
        "Section 106": 2,
        "Section 108(A)(a)-(c)": 3,
        "Section 108(B)(l), (m), (o), (p), (q)": 4,
        "Section 105": 5,
    }
    ranked.sort(
        key=lambda item: (
            -item["relevance_score"],
            section_priority.get(item["section"], 99),
            -len(item["matched_terms"]),
        )
    )
    return ranked[:top_k]

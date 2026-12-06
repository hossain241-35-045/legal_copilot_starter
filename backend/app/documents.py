from __future__ import annotations

import io
import re
from pathlib import PurePath

from docx import Document
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pypdf import PdfReader

from app.auth import get_current_user
from app.models import User

router = APIRouter(prefix="/api/documents", tags=["Document assistant"])

MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_EXTRACTED_CHARS = 60000
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".jpg", ".jpeg", ".png"}




def _google_vision_text(image_bytes: bytes) -> str:
    """Recognize printed or handwritten Bangla/English text through Cloud Vision."""
    try:
        from google.cloud import vision
        client = vision.ImageAnnotatorClient()
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=(
                "OCR is not configured. Install google-cloud-vision and configure "
                "Google Cloud Application Default Credentials before uploading scanned or image files."
            ),
        ) from exc

    response = client.document_text_detection(
        image=vision.Image(content=image_bytes),
        image_context=vision.ImageContext(language_hints=["bn", "en"]),
    )
    if response.error.message:
        raise HTTPException(status_code=502, detail="The OCR service could not process this page.")
    return (response.full_text_annotation.text or "").strip()


def _extract_text(filename: str, content: bytes) -> tuple[str, str]:
    extension = PurePath(filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail="Only PDF, DOCX and TXT files are supported.")

    try:
        if extension == ".pdf":
            if not content.startswith(b"%PDF"):
                raise HTTPException(status_code=400, detail="The uploaded file does not look like a valid PDF.")
            reader = PdfReader(io.BytesIO(content), strict=False)
            if reader.is_encrypted:
                raise HTTPException(status_code=422, detail="Password-protected PDFs are not supported.")
            pages = reader.pages[:50]
            page_texts = []
            used_ocr = False
            for page_index, page in enumerate(pages):
                page_text = page.extract_text() or ""
                if not page_text.strip():
                    # A PDF can mix digitally-generated and scanned pages.
                    # OCR just the scanned page instead of skipping it.
                    try:
                        import fitz
                        with fitz.open(stream=content, filetype="pdf") as rendered_pdf:
                            if page_index < min(len(rendered_pdf), 10):
                                pixmap = rendered_pdf.load_page(page_index).get_pixmap(
                                    matrix=fitz.Matrix(2, 2), alpha=False
                                )
                                page_text = _google_vision_text(pixmap.tobytes("png"))
                                used_ocr = used_ocr or bool(page_text)
                    except HTTPException:
                        raise
                    except ImportError as exc:
                        raise HTTPException(
                            status_code=503,
                            detail="Scanned PDF OCR requires PyMuPDF. Install backend requirements and retry.",
                        ) from exc
                page_texts.append(page_text)
            text = "\n".join(page_texts)
            file_type = "PDF (OCR)" if used_ocr else "PDF"
        elif extension == ".docx":
            if not content.startswith(b"PK"):
                raise HTTPException(status_code=400, detail="The uploaded file does not look like a valid DOCX document.")
            document = Document(io.BytesIO(content))
            paragraphs = [paragraph.text for paragraph in document.paragraphs if paragraph.text.strip()]
            table_text = [
                " | ".join(cell.text.strip() for cell in row.cells)
                for table in document.tables
                for row in table.rows
            ]
            text = "\n".join(paragraphs + table_text)
            file_type = "DOCX"
        elif extension in {".jpg", ".jpeg", ".png"}:
            text = _google_vision_text(content)
            file_type = extension.lstrip(".").upper() + " (OCR)"
        elif extension == ".txt":
            text = content.decode("utf-8-sig")
            file_type = "TXT"
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=422, detail="The file could not be read. Check the file format and try again.")

    text = re.sub(r"[\t\r ]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    if not text:
        detail = "No readable text was found. Try a clearer, well-lit scan or image with the page upright and in focus."
        raise HTTPException(status_code=422, detail=detail)
    if len(text) > MAX_EXTRACTED_CHARS:
        text = text[:MAX_EXTRACTED_CHARS]
    return text, file_type


def _sentences(text: str) -> list[str]:
    return [
        item.strip()
        for item in re.split(r"(?<=[.!?।])\s+|\n+", text)
        if len(item.strip()) >= 25
    ]


def _review_flags(text: str) -> list[dict[str, str]]:
    patterns = [
        ("Termination / notice", r"termination|terminate|notice period|end of (the )?agreement"),
        ("Payment / late fee", r"late fee|late payment|interest rate|overdue|penalty"),
        ("Deposit / refund", r"security deposit|refundable deposit|advance payment|refund"),
        ("Liability / indemnity", r"liability|liable|indemnif(?:y|ication)"),
        ("Renewal", r"automatic renewal|auto.?renew|renewal term"),
        ("Dispute resolution", r"arbitration|mediation|dispute resolution|jurisdiction"),
        ("Confidentiality / data", r"confidential|personal data|data sharing|non.?disclosure"),
    ]
    lowered = text.lower()
    flags = []
    for label, pattern in patterns:
        match = re.search(pattern, lowered)
        if match:
            flags.append({
                "topic": label,
                "matched_term": match.group(0),
                "note": "This topic appears in the text. Review the complete clause, conditions and applicable law with a qualified professional.",
            })
    return flags


@router.post("/analyze")
async def analyze_document(
    file: UploadFile = File(...),
    _: User = Depends(get_current_user),
):
    filename = PurePath(file.filename or "uploaded-document").name
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    await file.close()

    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File is too large. Maximum upload size is 5 MB.")

    text, file_type = _extract_text(filename, content)
    sentences = _sentences(text)
    summary = " ".join(sentences[:3]) if sentences else text[:900]
    key_points = sentences[:5] if sentences else [text[:500]]
    return {
        "status": "analysed",
        "filename": filename[:150],
        "file_type": file_type,
        "extracted_characters": len(text),
        "summary": summary[:1800],
        "key_points": key_points,
        "review_flags": _review_flags(text),
        "processing_note": ("OCR was used to read a scanned page or image. Bengali handwriting recognition is experimental and must be proofread. " if "(OCR)" in file_type else "") + "The application does not retain the upload after this request or save it to permanent document storage.",
        "limitations": [
            "This is extractive text processing, not an AI-generated legal opinion.",
            "Flags are keyword-based review prompts, not findings that a clause is illegal or risky.",
            "For Bengali handwriting, OCR quality is experimental; proofread names, dates, numbers and legal terms before relying on the extracted text.",
            "Scanned PDF OCR is limited to the first 10 pages; native text PDFs can use the first 50 pages.",
            "Only the first 50 PDF pages and first 60,000 extracted characters are analysed.",
        ],
        "disclaimer": "For academic demonstration only. Do not upload confidential client material. Ask a qualified lawyer to review the complete document.",
    }

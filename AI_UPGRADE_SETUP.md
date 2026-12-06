# AI Legal Assistant Upgrade — Setup and limitations

This feature branch adds an optional source-grounded legal chat assistant, OCR for scanned/image documents, AI voice output, a resumable official-law ingestion script, and an issue-based lawyer-matching endpoint.

## 1. Get the branch

From the repository root:

    git fetch origin
    git switch feature/ai-legal-assistant-upgrade
    git pull origin feature/ai-legal-assistant-upgrade

## 2. Install backend packages

    cd backend
    .\.venv\Scripts\Activate.ps1
    pip install -r requirements.txt

Do not replace or commit your existing real .env file. Add the new settings listed below to backend/.env locally.

## 3. AI legal chatbot

Create an API key in Google AI Studio and set:

    GEMINI_API_KEY=your_private_key
    GEMINI_MODEL=gemini-3.8-flash

The new endpoint is POST /api/chat/ask and requires login. It first retrieves passages from the indexed legal corpus, then asks the model to explain only those passages and cite their source labels. If there are no relevant passages, it returns an insufficient-source response rather than inventing an answer.

The old /api/questions/ask keyword-retrieval endpoint is unchanged.

## 4. Bangla handwriting / scanned document OCR

The document assistant now accepts PDF, DOCX, TXT, JPG, JPEG and PNG. For scanned PDFs and images it uses Google Cloud Vision document-text detection with Bangla and English language hints.

Configure Google Cloud Vision and Application Default Credentials. Example environment settings:

    GOOGLE_APPLICATION_CREDENTIALS=C:\secure\google-cloud-service-account.json

Keep the credential JSON outside the repository and never share it in chat or commit it to Git.

Scanned PDF OCR is limited to the first 10 pages; native text PDFs may still use the first 50 pages. The upload remains limited to 5 MB and extracted text to 60,000 characters.

Important: Google Cloud Vision marks Bengali handwriting recognition as experimental. Names, dates, amounts, section numbers and handwritten words must be manually checked before the text is used. OCR can misread handwriting and is not proof of the original document.

## 5. AI voice output

The chatbot's Listen button calls POST /api/voice/synthesize. It uses Gemini text-to-speech on Vertex AI. Configure a Google Cloud project, enable Vertex AI, configure Application Default Credentials, and set:

    GOOGLE_CLOUD_PROJECT=your_google_cloud_project_id
    GOOGLE_CLOUD_REGION=global
    GEMINI_TTS_MODEL=gemini-3.1-flash-tts-preview

The sample endpoint supports bn-BD and English. Cloud project, model access, billing and credentials are required; voice playback is not active until they are configured.

## 6. Bulk Bangladesh law ingestion

The official Laws of Bangladesh portal is the starting source:

    https://bdlaws.minlaw.gov.bd/laws-of-bangladesh.html

From the backend directory, test with a small sample first:

    python scripts/ingest_bdlaws.py --max-acts 5

Inspect backend/data/bdlaws_official_index.jsonl and compare the captured titles, Act numbers, sections and source URLs with the official portal. Then run the full job:

    python scripts/ingest_bdlaws.py

The script follows volume, Act/Ordinance and section links, pauses between requests, retries temporary failures and resumes by skipping URLs already captured. It writes a local JSONL corpus that the retrieval module reads automatically. The large output is ignored by Git and is not uploaded by cloning the repository.

This crawler is a first ingestion pipeline, not a certification that every Bangladesh Act, Ordinance, rule, regulation, circular, gazette, judgment or amendment has been captured. Portal layout changes can make the crawler miss records. Review extraction quality, completeness, amendment/repeal/commencement status and current consolidated text before relying on an entry. Re-run periodically to check for newly added laws.

## 7. Lawyer search and issue matching

The existing GET /api/lawyers?q=... search supports name and topic filters. The new POST /api/lawyers/recommend accepts a problem description, optional district and consultation mode, then matches issue keywords to expertise categories.

Current seeded profiles are fictional demo records. The matcher is only a demonstration of the workflow; it must not be presented as recommending real or verified advocates. Before a real launch, replace demo data with a lawfully obtained, regularly updated and independently verified advocate directory, and provide a way to correct or challenge profile data.

## 8. Current limitations and safe claims

- The AI assistant is grounded in retrieved source passages; it cannot answer every legal issue if the corpus lacks relevant material.
- Legal source retrieval can be incomplete or stale. The chatbot must cite sources and disclose when it cannot verify an issue.
- Bengali handwriting OCR is experimental; human proofreading is essential.
- Voice/OCR/chat need external Google credentials and may incur usage charges under the selected account and service plan.
- Lawyer matching is keyword/category matching, not an assessment of professional quality, success rate or suitability.
- The system is an academic legal-information tool, not a lawyer, court, or official legal authority.

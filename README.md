<div align="center">

<img src="assets/legal-copilot-banner.svg" alt="Legal Copilot banner" width="100%">

# Legal Copilot

### Bangladesh-Focused Legal Information & Document Assistance System

An academic software engineering prototype for exploring selected Bangladesh legal materials, preparing for legal consultations, and extracting useful text from uploaded documents.

[Project Documentation](PROJECT_DOCUMENTATION_v0.6.md) · [Bangla Setup Guide](START_HERE_BANGLA.md) · [API Swagger](http://127.0.0.1:8000/docs)

![Python](https://img.shields.io/badge/Python-FastAPI-3776AB?logo=python&logoColor=white)
![React](https://img.shields.io/badge/Frontend-React-61DAFB?logo=react&logoColor=20232A)
![Vite](https://img.shields.io/badge/Build-Vite-646CFF?logo=vite&logoColor=white)
![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white)
![Status](https://img.shields.io/badge/Prototype-v0.6.0-informational)

</div>

---

## Contents
- [Overview](#overview)
- [Current Features](#current-features)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Verification](#verification)
- [API Overview](#api-overview)
- [Limitations and Responsible Use](#limitations-and-responsible-use)
- [Project Documentation](#project-documentation)
- [Team](#team)

## Overview

Legal Copilot is a Bangladesh-focused academic prototype that brings together a small curated legal-information knowledge base and practical preparation tools in one web workspace. It demonstrates software engineering concepts including role-based access, source-aware retrieval, document text extraction, private user history, and administrative source management.

> **Academic prototype only — not legal advice.** The legal corpus is limited and may be incomplete or outdated. Verify legal information with authoritative sources and a qualified legal professional. Lawyer profiles in this prototype are fictional demonstration data.

## Current Features

| Module | Current capability |
|---|---|
| Legal Q&A | Keyword-overlap retrieval over selected lease-law materials, with source metadata when available and an insufficient-source fallback |
| Limited Bangla support | Matches a small curated set of Bangla terms and returns stored Bangla notes for selected questions |
| Document Assistant | Extracts PDF, DOCX and TXT text (5 MB maximum), then provides an extractive overview, key points and keyword-based review prompts |
| Authentication | Registration, login, JWT bearer authentication, Argon2 password hashing, and email-OTP password recovery (SMTP configuration required) |
| Private question history | Stores and returns a signed-in user's own question history |
| Lawyer directory demo | Six fictional profiles with filters and comparison of up to three profiles |
| Admin source management | Admin-only add, edit and deactivate operations for supplementary database source records |
| Preparation tools | Legal issue navigator, selected legal glossary entries and consultation checklist |

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Python, FastAPI, Pydantic |
| Database / ORM | SQLite, SQLAlchemy |
| Authentication | JWT bearer tokens, Argon2 password hashing |
| Document extraction | pypdf, python-docx, python-multipart |
| Testing | pytest, FastAPI TestClient, httpx |
| CI | GitHub Actions |

## Repository Structure

```text
legal_copilot_starter/
├── .github/workflows/       # Continuous integration
├── assets/                  # Repository artwork
├── backend/
│   ├── app/                 # FastAPI application
│   └── tests/               # Backend automated tests
├── docs/                    # Project documentation index and deliverables
├── frontend/
│   ├── public/
│   └── src/                 # React application
├── screenshots/             # Approved UI screenshots
├── PROJECT_DOCUMENTATION_v0.6.md
├── START_HERE_BANGLA.md
├── CONTRIBUTING.md
└── README.md
```

## Getting Started

### Prerequisites
- Python version supported by the backend dependencies
- Node.js and npm
- Git

### 1. Clone the repository

```powershell
git clone https://github.com/hossain241-35-045/legal_copilot_starter.git
cd legal_copilot_starter
git switch feature/lawyer-directory-privacy
```

### 2. Configure the backend

From the repository root:

```powershell
Copy-Item backend/.env.example backend/.env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Put the generated value in `SECRET_KEY` inside `backend/.env`. Configure a unique administrator email and a strong password there if you need to demonstrate the Admin Panel.

To enable **Forgot Password**, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, and the TLS settings in `backend/.env`. For Gmail, use an App Password created for an account with 2-Step Verification enabled; do not use your normal Gmail password. The OTP is valid for 10 minutes by default, is stored as a hash, and can only be used once. Restart the backend after changing `.env`. Never commit `backend/.env` or share its credentials.

### 3. Install and run the backend

In PowerShell:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend URLs:
- API: http://127.0.0.1:8000
- Swagger: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/api/health

### 4. Install and run the frontend

Open a second terminal at the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173). Keep both development servers running.

For a detailed Windows walkthrough, see [START_HERE_BANGLA.md](START_HERE_BANGLA.md).

## Verification

### Backend tests

From the repository root:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

### Frontend production build

In a separate terminal:

```powershell
cd frontend
npm ci
npm run build
```

GitHub Actions is configured to run backend tests and the frontend production build for pushes and pull requests targeting `main`, `feature/lawyer-directory-privacy`, and `feature/forgot-password-email-otp`.

## API Overview

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/health` | Public |
| GET | `/api/sources` | Public |
| POST | `/api/questions/ask` | Public |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/forgot-password` | Public; sends email OTP when an active account exists |
| POST | `/api/auth/verify-reset-otp` | Public; verifies the email OTP and returns a short-lived reset token |
| POST | `/api/auth/reset-password` | Public; requires the verified reset token |
| GET | `/api/auth/me` | Authenticated |
| GET | `/api/lawyers` | Public |
| GET | `/api/lawyers/{lawyer_id}` | Public |
| GET / POST / DELETE | `/api/history` | Authenticated; owner-scoped |
| DELETE | `/api/history/{history_id}` | Authenticated; owner-scoped |
| POST | `/api/documents/analyze` | Authenticated |
| GET / POST | `/api/admin/sources` | Admin |
| PUT / DELETE | `/api/admin/sources/{source_id}` | Admin |

For request schemas and response examples, run the backend and open [Swagger UI](http://127.0.0.1:8000/docs).

## Limitations and Responsible Use

- Legal Q&A uses keyword-overlap retrieval over a small curated set of legal notes. No LLM generation, embedding model or vector database is integrated.
- The bundled legal corpus focuses on selected lease-related provisions; it does not represent all Bangladesh laws.
- Bangla matching is limited to a small curated vocabulary and stored notes. The full interface is not bilingual.
- Document analysis is extractive and keyword-based. It does not provide an AI legal opinion, legal risk score or professional review. Scanned/image-only PDF OCR is not supported.
- Uploaded documents are not permanently stored by the application. Temporary request buffering may occur during processing. Do not upload confidential client documents.
- Lawyer profiles are fictional demo records. Lawyer verification, onboarding, appointment booking, chat and payments are not implemented.
- Admin management applies to supplementary database records. The bundled JSON seed corpus is read-only through the UI.
- Production deployment would require HTTPS, managed secrets, monitoring, backups, retention policies, legal-source governance and an independent security review.

## Project Documentation

See the [Documentation Index](docs/README.md).

| Document | Description |
|---|---|
| [Detailed v0.6 Documentation](PROJECT_DOCUMENTATION_v0.6.md) | Current prototype features, architecture, data model, privacy design and QA notes |
| [Bangla Setup Guide](START_HERE_BANGLA.md) | Beginner-friendly local setup instructions |
| [Documentation Index](docs/README.md) | Index and organization of project deliverables |

## Team

This is a two-member academic capstone project.

| Member | Contribution |
|---|---|
| Irfan Hossain Nazat | Backend development, integration, testing and project coordination |
| Deepa | Frontend development, integration, testing and project documentation |

Contributions and responsibilities should be represented accurately in the final academic submission.

---

<div align="center">

**Built as a Software Engineering capstone project**

Bangladesh-focused · Academic prototype · Responsible legal information

</div>

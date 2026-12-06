from __future__ import annotations

from io import BytesIO

from docx import Document
from reportlab.pdfgen import canvas

from app import auth as auth_module
from app.admin import ensure_environment_admin
from app.models import User
from app.security import hash_password, verify_password


TEST_PASSWORD = "Test-Password-123!"


def register_and_login(client, email: str, full_name: str = "Test User") -> tuple[str, dict]:
    registration = client.post(
        "/api/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "password": TEST_PASSWORD,
            "role": "admin",  # Untrusted extra input must never assign a role.
        },
    )
    assert registration.status_code == 201
    assert registration.json()["role"] == "user"

    login = client.post(
        "/api/auth/login",
        json={"email": email, "password": TEST_PASSWORD},
    )
    assert login.status_code == 200
    data = login.json()
    return data["access_token"], data["user"]


def create_admin(db_session, email: str = "admin.tests@example.com") -> User:
    admin = User(
        full_name="Test Administrator",
        email=email,
        password_hash=hash_password(TEST_PASSWORD),
        role="admin",
        is_active=True,
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


def admin_headers(client, email: str = "admin.tests@example.com") -> dict[str, str]:
    login = client.post(
        "/api/auth/login",
        json={"email": email, "password": TEST_PASSWORD},
    )
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def source_payload(**overrides) -> dict:
    payload = {
        "act_title": "Automated Test Source (Not Legislation)",
        "act_number": "TEST-001",
        "section": "TEST-01",
        "section_title": "Test-only source entry",
        "excerpt": (
            "This is a test-only placeholder. It does not reproduce or describe "
            "any real law, right, duty, or legal procedure."
        ),
        "plain_language_note": (
            "This record exists only to verify the administrator source API. "
            "It is not legal information."
        ),
        "plain_language_note_bn": "এটি কেবল স্বয়ংক্রিয় পরীক্ষার জন্য কাল্পনিক রেকর্ড।",
        "keywords": ["automated", "test"],
        "source_url": "https://example.org/legal-copilot-test",
        "source_publisher": "Legal Copilot Test Suite",
        "accessed_on": "2026-12-02",
    }
    payload.update(overrides)
    return payload


def authenticated_user(client, email: str = "document.user@example.com") -> dict[str, str]:
    token, _ = register_and_login(client, email)
    return {"Authorization": f"Bearer {token}"}


def make_docx() -> bytes:
    buffer = BytesIO()
    document = Document()
    document.add_heading("Sample tenancy agreement", level=1)
    document.add_paragraph(
        "The tenant must pay monthly rent and return the property at the end "
        "of the agreed rental term."
    )
    table = document.add_table(rows=1, cols=2)
    table.rows[0].cells[0].text = "Monthly rent"
    table.rows[0].cells[1].text = "BDT 18,000"
    document.save(buffer)
    return buffer.getvalue()


def make_pdf() -> bytes:
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer)
    pdf.drawString(
        72,
        720,
        "The tenant must pay monthly rent under this sample rental agreement.",
    )
    pdf.save()
    return buffer.getvalue()


def test_health_and_source_corpus(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["version"] == "0.6.0"
    assert health.json()["knowledge_base_chunks"] == 5

    sources = client.get("/api/sources")
    assert sources.status_code == 200
    assert sources.json()["count"] == 5


def test_english_and_bangla_legal_questions_and_fallback(client):
    english = client.post(
        "/api/questions/ask",
        json={"question": "What are the rules for a rental agreement in Bangladesh?"},
    )
    assert english.status_code == 200
    assert english.json()["status"] == "grounded_prototype"
    assert english.json()["retrieval"]["matched_chunks"] > 0
    assert any(item["section"] == "Section 107" for item in english.json()["sources"])

    bangla = client.post(
        "/api/questions/ask",
        json={"question": "বাংলাদেশে বাড়িভাড়ার চুক্তি করতে কী কী বিষয় খেয়াল রাখতে হয়?"},
    )
    assert bangla.status_code == 200
    assert bangla.json()["language"] == "bn"
    assert bangla.json()["answer_type"] == "curated_source_summary_bn_not_ai_generated"
    assert "ধারা" in bangla.json()["answer"]

    outside_corpus = client.post(
        "/api/questions/ask",
        json={"question": "Explain criminal sentencing for an unrelated offence."},
    )
    assert outside_corpus.status_code == 200
    assert outside_corpus.json()["status"] == "insufficient_source"
    assert outside_corpus.json()["sources"] == []


def test_registration_login_profile_and_role_escalation_prevention(client):
    token, user = register_and_login(client, "regular.user@example.com")
    assert user["role"] == "user"

    profile = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert profile.status_code == 200
    assert profile.json()["email"] == "regular.user@example.com"
    assert profile.json()["role"] == "user"

    assert client.get("/api/auth/me").status_code == 401
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "regular.user@example.com", "password": "wrong-password"},
    )
    assert bad_login.status_code == 401


def test_password_reset_email_otp_verification_and_password_change(client, monkeypatch):
    sent_emails = []
    monkeypatch.setenv("SMTP_HOST", "smtp.example.test")
    monkeypatch.setenv("SMTP_PORT", "587")
    monkeypatch.setenv("SMTP_FROM_EMAIL", "noreply@example.test")
    monkeypatch.setenv("SMTP_USE_TLS", "true")
    monkeypatch.setenv("SMTP_USE_SSL", "false")
    monkeypatch.setattr(
        auth_module,
        "send_password_reset_email",
        lambda to_email, full_name, otp: sent_emails.append((to_email, full_name, otp)),
    )

    register_and_login(client, "password.reset@example.com", "Password Reset User")

    # Existing and unknown addresses receive the same public response.
    forgot = client.post(
        "/api/auth/forgot-password",
        json={"email": "password.reset@example.com"},
    )
    assert forgot.status_code == 200
    assert "If an active account exists" in forgot.json()["message"]
    assert len(sent_emails) == 1
    sent_email, sent_name, otp = sent_emails[0]
    assert sent_email == "password.reset@example.com"
    assert sent_name == "Password Reset User"
    assert len(otp) == 6 and otp.isdigit()

    unknown = client.post(
        "/api/auth/forgot-password",
        json={"email": "unknown.reset@example.com"},
    )
    assert unknown.status_code == 200
    assert unknown.json() == forgot.json()
    assert len(sent_emails) == 1

    # A wrong code is rejected, but the correct code remains usable within the attempt limit.
    wrong_otp = "000000" if otp != "000000" else "000001"
    wrong = client.post(
        "/api/auth/verify-reset-otp",
        json={"email": sent_email, "otp": wrong_otp},
    )
    assert wrong.status_code == 400

    verified = client.post(
        "/api/auth/verify-reset-otp",
        json={"email": sent_email, "otp": otp},
    )
    assert verified.status_code == 200
    reset_token = verified.json()["reset_token"]
    assert reset_token

    # Password reset requires the short-lived token returned only after OTP verification.
    missing_token = client.post(
        "/api/auth/reset-password",
        json={"email": sent_email, "new_password": "New-Test-Password-456!"},
    )
    assert missing_token.status_code == 422

    changed = client.post(
        "/api/auth/reset-password",
        json={
            "email": sent_email,
            "reset_token": reset_token,
            "new_password": "New-Test-Password-456!",
        },
    )
    assert changed.status_code == 200
    assert client.post(
        "/api/auth/login",
        json={"email": sent_email, "password": TEST_PASSWORD},
    ).status_code == 401
    assert client.post(
        "/api/auth/login",
        json={"email": sent_email, "password": "New-Test-Password-456!"},
    ).status_code == 200

    # A reset token cannot be reused after a successful password change.
    reused = client.post(
        "/api/auth/reset-password",
        json={
            "email": sent_email,
            "reset_token": reset_token,
            "new_password": "Another-Test-Password-789!",
        },
    )
    assert reused.status_code == 400


def test_private_history_isolation_and_owner_only_deletion(client):
    user_a_token, _ = register_and_login(client, "person.a@example.com", "Person A")
    user_b_token, _ = register_and_login(client, "person.b@example.com", "Person B")
    user_a_headers = {"Authorization": f"Bearer {user_a_token}"}
    user_b_headers = {"Authorization": f"Bearer {user_b_token}"}

    created = client.post(
        "/api/history",
        headers=user_a_headers,
        json={
            "question": "What does Section 106 say about lease notice?",
            "answer_summary": "  Private answer summary.  ",
            "result_status": " grounded_prototype ",
        },
    )
    assert created.status_code == 201
    history_id = created.json()["id"]
    assert created.json()["answer_summary"] == "Private answer summary."
    assert created.json()["result_status"] == "grounded_prototype"

    user_b_history = client.get("/api/history", headers=user_b_headers)
    assert user_b_history.status_code == 200
    assert user_b_history.json() == []

    # A user must not be able to delete another user's record or infer its existence.
    forbidden_delete = client.delete(
        f"/api/history/{history_id}",
        headers=user_b_headers,
    )
    assert forbidden_delete.status_code == 404

    user_a_history = client.get("/api/history", headers=user_a_headers)
    assert [item["id"] for item in user_a_history.json()] == [history_id]

    own_delete = client.delete(f"/api/history/{history_id}", headers=user_a_headers)
    assert own_delete.status_code == 204
    assert client.get("/api/history", headers=user_a_headers).json() == []

    # Bulk deletion is also constrained to the authenticated owner.
    for suffix in ("one", "two"):
        saved = client.post(
            "/api/history",
            headers=user_a_headers,
            json={
                "question": f"Test question number {suffix} about lease terms?",
                "result_status": "grounded_prototype",
            },
        )
        assert saved.status_code == 201

    bulk_delete = client.delete("/api/history", headers=user_a_headers)
    assert bulk_delete.status_code == 204
    assert client.get("/api/history", headers=user_a_headers).json() == []
    assert client.get("/api/history", headers=user_b_headers).json() == []


def test_history_rejects_whitespace_only_questions(client):
    token, _ = register_and_login(client, "history.validation@example.com")
    response = client.post(
        "/api/history",
        headers={"Authorization": f"Bearer {token}"},
        json={"question": "       ", "result_status": "ok"},
    )
    assert response.status_code == 422


def test_lawyer_directory_search_filters_and_profile_detail(client):
    all_profiles = client.get("/api/lawyers")
    assert all_profiles.status_code == 200
    assert len(all_profiles.json()) == 6
    assert all(item["is_demo"] is True for item in all_profiles.json())

    filtered = client.get(
        "/api/lawyers",
        params={
            "expertise": "Property Law",
            "district": "Dhaka",
            "mode": "Online",
            "max_fee": 1200,
        },
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1
    assert filtered.json()[0]["display_name"] == "Demo Lawyer 02"

    searched = client.get("/api/lawyers", params={"q": "criminal"})
    assert searched.status_code == 200
    assert [item["display_name"] for item in searched.json()] == ["Demo Lawyer 04"]

    detail = client.get(f"/api/lawyers/{filtered.json()[0]['id']}")
    assert detail.status_code == 200
    assert detail.json()["district"] == "Dhaka"
    assert client.get("/api/lawyers/99999").status_code == 404
    assert client.get("/api/lawyers", params={"max_fee": -1}).status_code == 422


def test_document_assistant_requires_authentication(client):
    response = client.post(
        "/api/documents/analyze",
        files={"file": ("agreement.txt", b"Sample rental agreement text.", "text/plain")},
    )
    assert response.status_code == 401


def test_document_assistant_extracts_txt_docx_and_pdf(client):
    headers = authenticated_user(client)

    txt_content = (
        b"SAMPLE RENTAL AGREEMENT. The tenant must pay rent by the fifth day "
        b"of each month. The security deposit is refundable after inspection. "
        b"Either party may terminate the agreement by written notice."
    )
    txt = client.post(
        "/api/documents/analyze",
        headers=headers,
        files={"file": ("sample_rental_agreement.txt", txt_content, "text/plain")},
    )
    assert txt.status_code == 200
    assert txt.json()["file_type"] == "TXT"
    assert txt.json()["extracted_characters"] > 100
    assert any(flag["topic"] == "Deposit / refund" for flag in txt.json()["review_flags"])
    assert any(flag["topic"] == "Termination / notice" for flag in txt.json()["review_flags"])

    docx = client.post(
        "/api/documents/analyze",
        headers=headers,
        files={
            "file": (
                "sample_agreement.docx",
                make_docx(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert docx.status_code == 200
    assert docx.json()["file_type"] == "DOCX"
    assert "BDT 18,000" in docx.json()["summary"] + " ".join(docx.json()["key_points"])

    pdf = client.post(
        "/api/documents/analyze",
        headers=headers,
        files={"file": ("sample_agreement.pdf", make_pdf(), "application/pdf")},
    )
    assert pdf.status_code == 200
    assert pdf.json()["file_type"] == "PDF"
    assert "monthly rent" in (pdf.json()["summary"] + " ".join(pdf.json()["key_points"])).lower()


def test_document_assistant_rejects_unsupported_empty_and_oversized_files(client):
    headers = authenticated_user(client, "document.validation@example.com")

    unsupported = client.post(
        "/api/documents/analyze",
        headers=headers,
        files={"file": ("script.exe", b"not allowed", "application/octet-stream")},
    )
    assert unsupported.status_code == 415

    empty = client.post(
        "/api/documents/analyze",
        headers=headers,
        files={"file": ("empty.txt", b"", "text/plain")},
    )
    assert empty.status_code == 400

    oversized = client.post(
        "/api/documents/analyze",
        headers=headers,
        files={"file": ("large.txt", b"x" * (5 * 1024 * 1024 + 1), "text/plain")},
    )
    assert oversized.status_code == 413


def test_admin_source_create_update_list_and_deactivate(client, db_session):
    create_admin(db_session)
    headers = admin_headers(client)

    assert client.get("/api/admin/sources", headers=headers).json() == []

    created = client.post(
        "/api/admin/sources",
        headers=headers,
        json=source_payload(),
    )
    assert created.status_code == 201
    source_id = created.json()["id"]
    assert created.json()["act_title"] == "Automated Test Source (Not Legislation)"

    listed = client.get("/api/admin/sources", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    public_sources_with_admin_entry = client.get("/api/sources")
    assert public_sources_with_admin_entry.status_code == 200
    assert public_sources_with_admin_entry.json()["count"] == 6
    assert any(
        item["chunk_id"] == f"ADMIN-SOURCE-{source_id}"
        for item in public_sources_with_admin_entry.json()["sources"]
    )

    update = client.put(
        f"/api/admin/sources/{source_id}",
        headers=headers,
        json=source_payload(
            act_title="Updated Automated Test Source",
            section_title="Updated title",
        ),
    )
    assert update.status_code == 200
    assert update.json()["act_title"] == "Updated Automated Test Source"
    assert update.json()["section_title"] == "Updated title"

    invalid_date = client.post(
        "/api/admin/sources",
        headers=headers,
        json=source_payload(accessed_on="not-a-date"),
    )
    assert invalid_date.status_code == 422

    deleted = client.delete(f"/api/admin/sources/{source_id}", headers=headers)
    assert deleted.status_code == 204
    assert client.get("/api/admin/sources", headers=headers).json() == []

    # Deactivated database sources must no longer enter the public retrieval corpus.
    public_sources = client.get("/api/sources")
    assert public_sources.status_code == 200
    assert public_sources.json()["count"] == 5


def test_regular_user_cannot_manage_admin_sources(client):
    token, _ = register_and_login(client, "nonadmin@example.com")
    response = client.get(
        "/api/admin/sources",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403


def test_admin_bootstrap_creates_only_an_environment_configured_admin(
    db_session,
    monkeypatch,
):
    monkeypatch.setenv("ADMIN_EMAIL", "bootstrap.admin@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "Bootstrap-Admin-123!")
    monkeypatch.setenv("ADMIN_FULL_NAME", "Bootstrap Test Admin")

    ensure_environment_admin(db_session)
    db_session.expire_all()
    admin = db_session.query(User).filter_by(email="bootstrap.admin@example.com").one()
    assert admin.role == "admin"
    assert verify_password("Bootstrap-Admin-123!", admin.password_hash)

    # Startup bootstrap is idempotent; it must not duplicate an existing account.
    ensure_environment_admin(db_session)
    assert db_session.query(User).filter_by(email="bootstrap.admin@example.com").count() == 1


def test_admin_bootstrap_does_not_promote_an_existing_regular_user(db_session, monkeypatch):
    existing_user = User(
        full_name="Existing Standard User",
        email="existing.user@example.com",
        password_hash=hash_password(TEST_PASSWORD),
        role="user",
        is_active=True,
    )
    db_session.add(existing_user)
    db_session.commit()

    monkeypatch.setenv("ADMIN_EMAIL", "existing.user@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "Bootstrap-Admin-123!")
    ensure_environment_admin(db_session)

    db_session.expire_all()
    saved_user = db_session.query(User).filter_by(email="existing.user@example.com").one()
    assert saved_user.role == "user"


def test_user_cannot_claim_admin_role_even_when_registration_includes_extra_field(client):
    token, user = register_and_login(client, "role.test@example.com")
    assert user["role"] == "user"
    response = client.get(
        "/api/admin/sources",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403


def test_ai_chat_requires_login_and_returns_insufficient_source_without_hallucinating(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    unauthenticated = client.post(
        "/api/chat/ask",
        json={"question": "Explain criminal sentencing procedure in Bangladesh."},
    )
    assert unauthenticated.status_code == 401

    headers = authenticated_user(client, "chatbot.user@example.com")
    response = client.post(
        "/api/chat/ask",
        headers=headers,
        json={"question": "Explain criminal sentencing procedure in Bangladesh."},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "insufficient_source"
    assert response.json()["sources"] == []


def test_ai_chat_requires_gemini_configuration_for_retrieved_law(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    headers = authenticated_user(client, "chatbot.config@example.com")
    response = client.post(
        "/api/chat/ask",
        headers=headers,
        json={"question": "What does Section 107 say about registration of a lease?"},
    )
    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]


def test_voice_endpoint_requires_authentication_and_cloud_configuration(client, monkeypatch):
    payload = {"text": "Hello", "language": "en-US"}
    unauthenticated = client.post("/api/voice/synthesize", json=payload)
    assert unauthenticated.status_code == 401

    monkeypatch.delenv("GOOGLE_CLOUD_PROJECT", raising=False)
    headers = authenticated_user(client, "voice.config@example.com")
    response = client.post(
        "/api/voice/synthesize",
        headers=headers,
        json=payload,
    )
    assert response.status_code == 503


def test_issue_based_lawyer_recommendation_is_explicit_about_demo_profiles(client):
    response = client.post(
        "/api/lawyers/recommend",
        json={
            "problem": "My landlord is refusing to return my rent deposit and threatens eviction.",
            "district": "Dhaka",
            "mode": "Online",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["category"][0] == "Property Law"
    assert data["suggestions"]
    assert all(item["is_demo"] is True for item in data["suggestions"])
    assert "fictional demonstration profiles" in data["notice"]


def test_issue_based_lawyer_recommendation_asks_for_more_detail_when_unclear(client):
    response = client.post(
        "/api/lawyers/recommend",
        json={"problem": "I have a problem and need help."},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "needs_more_detail"
    assert response.json()["suggestions"] == []


def test_document_assistant_accepts_image_upload_but_requires_ocr_configuration(client):
    headers = authenticated_user(client, "ocr.config@example.com")
    # Tiny PNG signature/content is enough to reach the OCR adapter. The adapter
    # must return a clear configuration response when Vision credentials are absent.
    png = (
        b"\x89PNG\r\n\x1a\n"
        b"\x00\x00\x00\rIHDR"
        b"\x00\x00\x00\x01\x00\x00\x00\x01"
        b"\x08\x02\x00\x00\x00\x90wS\xde"
    )
    response = client.post(
        "/api/documents/analyze",
        headers=headers,
        files={"file": ("handwritten-note.png", png, "image/png")},
    )
    assert response.status_code in (422, 503)

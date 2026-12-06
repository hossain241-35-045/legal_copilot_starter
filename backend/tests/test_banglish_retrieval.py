from app.retrieval import retrieve_passages, tokenize


def test_banglish_rental_notice_question_retrieves_section_106():
    question = (
        "Amar bariwala amake kono likhito notice chara 3 diner moddhe "
        "basha chere dite bolse. Eta ki korte pare?"
    )

    passages = retrieve_passages(question, top_k=5)

    assert any(item["section"] == "Section 106" for item in passages)


def test_banglish_rent_agreement_question_retrieves_section_107():
    question = "Amar bari bhara chukti register korte hobe?"

    passages = retrieve_passages(question, top_k=5)

    assert any(item["section"] == "Section 107" for item in passages)


def test_banglish_query_expands_common_terms():
    terms = tokenize("bariwala bhara chukti likhito notice jomi dolil")

    assert {"landlord", "rent", "lease", "agreement", "written", "notice"} <= terms
    assert {"land", "property", "deed", "instrument"} & terms

"""Small, explicit Banglish-to-legal-keyword expansion for retrieval.

This is a curated query-normalisation aid, not a general-purpose translator.
It only maps common Romanised Bangla words to English legal-search concepts.
"""

import re
from unicodedata import normalize

BANGLISH_STOP_WORDS = {
    "ami", "amar", "amake", "amader", "amra", "apni", "apnar",
    "tumi", "tomar", "tomake", "tomader", "tar", "take", "tara", "tader",
    "se", "she", "ora", "oder", "eta", "seta", "ei", "oi", "ekhane",
    "okhane", "ki", "kiki", "kivabe", "kibhabe", "keno", "kobe", "kothay",
    "kono", "ke", "kar", "kake", "theke", "jonno", "diye", "diyе",
    "kore", "korte", "korbo", "kori", "koren", "korle", "kora",
    "hobe", "hoy", "hoye", "hoyese", "hoise", "ache", "ase", "nai", "nei",
    "dite", "dibo", "dibe", "diben", "dilam", "dise", "bolse", "bollo",
    "ekta", "ekhon", "abar", "ar", "ebong", "ba", "na", "naki",
    "moddhe", "modhye", "sathe", "shathe", "chara", "charai",
    "amar", "apnader", "please",
}

BANGLISH_QUERY_TERMS = {
    # Rent, tenancy and people
    "bhara": {"rent", "rental", "lease", "tenancy"},
    "vara": {"rent", "rental", "lease", "tenancy"},
    "vარა": {"rent", "rental", "lease", "tenancy"},
    "bharatia": {"tenant", "lessee", "tenancy", "lease"},
    "varatia": {"tenant", "lessee", "tenancy", "lease"},
    "bariwala": {"landlord", "lessor", "lease", "rental"},
    "barivala": {"landlord", "lessor", "lease", "rental"},
    "barir": {"landlord", "property", "rental", "lease"},
    "basha": {"property", "rental", "lease", "tenancy"},
    "basabari": {"property", "rental", "lease", "tenancy"},
    "bari": {"property", "rental", "lease"},
    "ghor": {"property", "rental", "lease"},
    "malik": {"owner", "landlord", "lessor", "property"},
    "barir-malیک": {"owner", "landlord", "lessor", "property"},
    "varaṭia": {"tenant", "lessee", "tenancy", "lease"},
    "varatia": {"tenant", "lessee", "tenancy", "lease"},
    # Agreements, notices and ending a tenancy
    "chukti": {"agreement", "contract", "lease", "instrument"},
    "chuktir": {"agreement", "contract", "lease", "instrument"},
    "likhito": {"written", "notice", "document"},
    "lekha": {"written", "document"},
    "likhe": {"written", "document"},
    "notish": {"notice", "written", "terminate"},
    "natish": {"notice", "written", "terminate"},
    "chere": {"leave", "terminate", "termination", "notice"},
    "charte": {"leave", "terminate", "termination", "notice"},
    "chharte": {"leave", "terminate", "termination", "notice"},
    "ber": {"eviction", "evict", "terminate", "notice"},
    "ucchhed": {"eviction", "evict", "terminate", "notice"},
    "koto": {"duration", "days", "notice"},
    "diner": {"days", "duration", "notice"},
    "din": {"days", "duration", "notice"},
    "mas": {"month", "monthly", "duration", "term"},
    "mash": {"month", "monthly", "duration", "term"},
    "maser": {"month", "monthly", "duration", "term"},
    "bochor": {"year", "yearly", "duration", "term"},
    "bochhor": {"year", "yearly", "duration", "term"},
    # Land and property
    "jomi": {"land", "property", "immovable"},
    "jomir": {"land", "property", "immovable"},
    "jomijoma": {"land", "property", "immovable"},
    "dolil": {"deed", "instrument", "document"},
    "dalil": {"deed", "instrument", "document"},
    "khotian": {"record", "land", "property"},
    "khatiyan": {"record", "land", "property"},
    "namjari": {"mutation", "land", "property", "record"},
    "odhikar": {"rights", "right", "property"},
    "odikar": {"rights", "right", "property"},
    "dabi": {"claim", "rights", "right"},
    "somossa": {"problem", "dispute", "issue"},
    "shomossha": {"problem", "dispute", "issue"},
    "ain": {"law", "act"},
    "dhara": {"section", "provision"},
}


def expand_banglish_query(text: str) -> str:
    """Replace known Romanised Bangla words with legal-search terms.

    Unknown words are retained, so ordinary English queries remain usable.
    Bengali-script tokens are also retained for the existing Bangla vocabulary.
    """
    normalised = normalize("NFKC", text.lower())
    tokens = re.findall(r"[a-z]+|[\u0980-\u09FF]+", normalised)
    expanded: list[str] = []
    for token in tokens:
        if token in BANGLISH_STOP_WORDS:
            continue
        mapped = BANGLISH_QUERY_TERMS.get(token)
        if mapped:
            expanded.extend(sorted(mapped))
        else:
            expanded.append(token)
    return " ".join(expanded)

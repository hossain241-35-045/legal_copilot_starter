# Official Bangladesh law corpus ingestion

This script replaces manual one-by-one legal-source uploads with a resumable bulk-indexing workflow.

From the backend directory:

    python scripts/ingest_bdlaws.py --max-acts 5

Review the small sample before a larger run. To process the chronological volumes exposed by the official Laws of Bangladesh portal:

    python scripts/ingest_bdlaws.py

The crawler follows the portal's volume, Act/Ordinance and section links, pauses between requests, retries temporary failures, and resumes by skipping URLs already present in backend/data/bdlaws_official_index.jsonl.

The generated JSONL is intentionally local and ignored by Git. Run ingestion on each developer/deployment machine or place the approved data file in shared secure storage. It is not included in a Git clone.

This is a source-ingestion step, not a guarantee that every rule, regulation, circular, gazette, judgement, repeal, amendment, commencement provision or current consolidated text has been indexed. The source portal's listing scope should be checked. In particular, amendment Acts and Ordinances must be associated with the principal Act and checked for current status before answers are relied on.

Recommended process:
1. Run a small sample and inspect the extracted records.
2. Run the full indexing job with the respectful default request delay.
3. Compare the discovered titles and section counts against the official portal.
4. Re-run periodically to pick up newly listed legislation.
5. Keep source URLs and access dates in the knowledge base.

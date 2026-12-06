"""
Bulk-index public Bangladesh legislation from the official Laws of Bangladesh portal.

Run from the backend directory:
    python scripts/ingest_bdlaws.py
Test a small sample first:
    python scripts/ingest_bdlaws.py --max-acts 5

The output is a local JSONL snapshot (not committed to Git). The crawler is resumable:
already indexed source URLs are skipped on later runs. The portal includes Acts and
Ordinances in chronological volumes; this script follows those links and their
section pages rather than asking an administrator to upload each PDF manually.

Important: an indexed portal copy is not a legal opinion or a guarantee that every
law is currently in force. Amending, repealing, saving and commencement provisions
must be reviewed when answering a specific legal question.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
from datetime import date
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://bdlaws.minlaw.gov.bd/"
INDEX_URL = urljoin(BASE_URL, "laws-of-bangladesh.html")
OUTPUT_PATH = Path(__file__).resolve().parents[1] / "data" / "bdlaws_official_index.jsonl"
PUBLISHER = "Legislative and Parliamentary Affairs Division, Ministry of Law, Justice and Parliamentary Affairs"
VOLUME_RE = re.compile(r"/volume-\d+\.html$", re.I)
ACT_RE = re.compile(r"/(?:act|act-print)-\d+\.html$", re.I)
SECTION_RE = re.compile(r"/section-\d+\.html$", re.I)


def make_session() -> requests.Session:
    session = requests.Session()
    session.headers.update({
        "User-Agent": "LegalCopilotAcademicResearch/1.0 (respectful low-rate public-law indexing)",
        "Accept": "text/html,application/xhtml+xml",
    })
    return session


def fetch_soup(session: requests.Session, url: str, delay: float) -> BeautifulSoup:
    time.sleep(delay)
    last_error = None
    for attempt in range(4):
        try:
            response = session.get(url, timeout=35)
            if response.status_code in (429, 500, 502, 503, 504):
                time.sleep(min(2 ** attempt, 12))
                continue
            response.raise_for_status()
            return BeautifulSoup(response.text, "html.parser")
        except requests.RequestException as exc:
            last_error = exc
            time.sleep(min(2 ** attempt, 12))
    raise RuntimeError(f"Could not fetch {url}: {last_error}")


def clean_page_text(soup: BeautifulSoup) -> str:
    # Remove common site chrome so the index and navigation labels do not dominate search.
    for node in soup.select("script, style, nav, header, footer, form, .breadcrumb, .sidebar, .menu, .navigation"):
        node.decompose()

    headings = soup.find_all(["h1", "h2", "h3", "h4"])
    body = soup.body or soup
    chosen = None
    for heading in headings:
        current = heading
        for _ in range(5):
            if current.parent is None:
                break
            current = current.parent
            text = current.get_text("\n", strip=True)
            if 350 <= len(text) <= 50000:
                chosen = current
                break
        if chosen is not None:
            break

    text = (chosen or body).get_text("\n", strip=True)
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines()]
    lines = [line for line in lines if line and not line.startswith("Copyright ©")]
    return "\n".join(lines)[:60000]


def get_title(soup: BeautifulSoup, fallback: str) -> str:
    for tag_name in ("h3", "h2", "h1"):
        heading = soup.find(tag_name)
        if heading:
            value = heading.get_text(" ", strip=True)
            if value and len(value) < 300:
                return value
    if soup.title and soup.title.get_text(strip=True):
        return soup.title.get_text(" ", strip=True).split("|")[0].strip()[:300]
    return fallback


def discover_links(soup: BeautifulSoup, current_url: str, pattern: re.Pattern[str]) -> list[str]:
    links = []
    for anchor in soup.find_all("a", href=True):
        absolute = urljoin(current_url, anchor["href"])
        parsed = urlparse(absolute)
        if parsed.netloc.lower() != urlparse(BASE_URL).netloc:
            continue
        if pattern.search(parsed.path):
            links.append(absolute)
    return sorted(set(links))


def section_number(text: str, url: str) -> str:
    for line in text.splitlines()[:20]:
        match = re.search(r"(?:ধারা|section|সেকশন)\s*([0-9০-৯ক-হঅ-য়()A-Za-z.-]+)", line, re.I)
        if match:
            return match.group(1).strip()
    match = re.search(r"section-(\d+)\.html", url, re.I)
    return match.group(1) if match else "Full Act text"


def existing_urls() -> set[str]:
    seen: set[str] = set()
    if OUTPUT_PATH.exists():
        with OUTPUT_PATH.open("r", encoding="utf-8") as file:
            for line in file:
                try:
                    record = json.loads(line)
                    if record.get("source_url"):
                        seen.add(record["source_url"])
                except json.JSONDecodeError:
                    continue
    return seen


def write_record(record: dict) -> None:
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_PATH.open("a", encoding="utf-8") as file:
        file.write(json.dumps(record, ensure_ascii=False) + "\n")


def record_from_page(session: requests.Session, page_url: str, delay: float, act_title: str) -> dict | None:
    soup = fetch_soup(session, page_url, delay)
    body_text = clean_page_text(soup)
    if len(body_text) < 40:
        return None
    page_title = get_title(soup, act_title)
    number = ""
    for line in body_text.splitlines()[:15]:
        if re.search(r"(?:সনের|Act No\.?|Ordinance No\.?)", line, re.I):
            number = line[:180]
            break
    return {
        "chunk_id": "BDLAWS-" + re.sub(r"[^0-9A-Za-z]+", "-", page_url.rstrip("/").split("/")[-1]).strip("-"),
        "source_id": page_url,
        "act_title": act_title[:300],
        "act_number": number,
        "section": section_number(body_text, page_url),
        "section_title": page_title[:300],
        "excerpt": body_text,
        "plain_language_note": body_text,
        "plain_language_note_bn": "",
        "keywords": [],
        "source_url": page_url,
        "source_publisher": PUBLISHER,
        "source_status": "official_bdlaws_portal_snapshot_not_legal_verification",
        "accessed_on": date.today().isoformat(),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Bulk-index Bangladesh Laws portal sections.")
    parser.add_argument("--max-acts", type=int, default=0, help="Limit the number of Acts for a quick test; 0 means no limit.")
    parser.add_argument("--delay-seconds", type=float, default=0.6, help="Delay between requests (default: 0.6 seconds).")
    parser.add_argument("--force", action="store_true", help="Re-fetch pages already in the local JSONL snapshot.")
    args = parser.parse_args()

    if args.delay_seconds < 0.3:
        parser.error("Please use --delay-seconds of at least 0.3 to avoid aggressive requests.")

    session = make_session()
    seen = set() if args.force else existing_urls()
    print(f"Existing indexed pages: {len(seen)}")

    index_soup = fetch_soup(session, INDEX_URL, args.delay_seconds)
    volume_urls = discover_links(index_soup, INDEX_URL, VOLUME_RE)
    if not volume_urls:
        print("No chronological volume pages were found. The portal layout may have changed.", file=sys.stderr)
        return 2

    act_urls: list[str] = []
    for volume_url in volume_urls:
        try:
            volume_soup = fetch_soup(session, volume_url, args.delay_seconds)
            act_urls.extend(discover_links(volume_soup, volume_url, ACT_RE))
        except Exception as exc:
            print(f"Skipping volume {volume_url}: {exc}", file=sys.stderr)

    act_urls = sorted(set(act_urls))
    if args.max_acts:
        act_urls = act_urls[:args.max_acts]
    print(f"Discovered Acts/Ordinances: {len(act_urls)}")

    indexed = 0
    for act_index, act_url in enumerate(act_urls, start=1):
        if act_url in seen and not args.force:
            continue
        try:
            act_soup = fetch_soup(session, act_url, args.delay_seconds)
            act_title = get_title(act_soup, act_url)
            section_urls = discover_links(act_soup, act_url, SECTION_RE)
            act_path = urlparse(act_url).path.rsplit("/", 1)[-1].replace(".html", "")
            section_urls = [
                item for item in section_urls
                if f"/{act_path}/" in urlparse(item).path
            ]
            pages = section_urls or [act_url]
            for page_url in pages:
                if page_url in seen and not args.force:
                    continue
                try:
                    record = record_from_page(session, page_url, args.delay_seconds, act_title)
                    if record:
                        write_record(record)
                        seen.add(page_url)
                        indexed += 1
                except Exception as exc:
                    print(f"  Page skipped: {page_url} ({exc})", file=sys.stderr)
            print(f"[{act_index}/{len(act_urls)}] {act_title}: {len(pages)} section page(s), new pages {indexed}")
        except Exception as exc:
            print(f"Act skipped: {act_url} ({exc})", file=sys.stderr)

    print(f"Done. New indexed section pages: {indexed}")
    print(f"Local corpus: {OUTPUT_PATH}")
    print("Review the corpus and check amendment/repeal status before treating an answer as current law.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

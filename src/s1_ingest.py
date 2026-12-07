"""S1 Ingest: get each registered source's text, apply the date gate, hash it.

Order of preference: data/manual_text/<sid>.txt (curated copy: transcripts, abstracts,
pasted public text) -> a live fetch with httpx + trafilatura (robots.txt respected,
1 request/s). Offline runs never fetch. Writes data/text/<sid>.txt and data/text/_meta.json.
"""
from __future__ import annotations

import time
import urllib.robotparser
from datetime import date, datetime, timezone
from urllib.parse import urlparse

from .common import MANUAL_TEXT_DIR, OUT, TEXT_DIR, DATA, config, log, read_csv, read_json, sha256, stage_log, write_json

USER_AGENT = "MathPulse-research-bot/1.0 (hackathon; offline evidence pipeline)"


def event_gate(row: dict) -> str | None:
    """Return a rejection reason if the source predates every event it comments on."""
    events = config()["events"]
    tags = [t for t in row["event_tags"].split(";") if t]
    if not tags:
        return "no event tag"
    try:
        d = date.fromisoformat(row["date"])
    except ValueError:
        return f"unparseable date {row['date']!r}"
    earliest = min(date.fromisoformat(events[t]["date"]) for t in tags if t in events)
    if d < earliest:
        return f"predates event ({row['date']} < {earliest})"
    return None


def _allowed(url: str) -> bool:
    parts = urlparse(url)
    rp = urllib.robotparser.RobotFileParser(f"{parts.scheme}://{parts.netloc}/robots.txt")
    try:
        rp.read()
    except Exception:  # unreachable robots.txt: be conservative
        return False
    return rp.can_fetch(USER_AGENT, url)


def fetch(url: str) -> str | None:
    import httpx
    import trafilatura

    if not _allowed(url):
        log.warning("robots.txt disallows %s", url)
        return None
    time.sleep(1.0)  # 1 request per second
    r = httpx.get(url, headers={"User-Agent": USER_AGENT}, follow_redirects=True, timeout=30)
    r.raise_for_status()
    return trafilatura.extract(r.text, include_comments=False, include_tables=False)


def run(offline: bool = True) -> dict:
    sources = read_csv(DATA / "sources.csv").to_dict("records")
    TEXT_DIR.mkdir(parents=True, exist_ok=True)
    meta_path = TEXT_DIR / "_meta.json"
    meta = read_json(meta_path) if meta_path.exists() else {}
    gated, missing, ok = [], [], 0
    for row in sources:
        sid = row["source_id"]
        reason = event_gate(row)
        if reason:
            gated.append({"url": row["url"], "title": row["title"], "reason": reason, "slice": "S1 date gate"})
            continue
        manual = MANUAL_TEXT_DIR / f"{sid}.txt"
        text, origin = None, row["text_origin"]
        if manual.exists() and manual.read_text(encoding="utf-8").strip():
            text = manual.read_text(encoding="utf-8")
        elif not offline and row["url"] and origin != "manual_pending":
            try:
                text = fetch(row["url"])
                origin = "fetched"
            except Exception as exc:  # noqa: BLE001 - log and continue, the register keeps the source
                log.warning("fetch failed for %s: %s", sid, exc)
        if not text:
            missing.append(sid)
            continue
        (TEXT_DIR / f"{sid}.txt").write_text(text, encoding="utf-8")
        h = sha256(text)
        prev = meta.get(sid, {})
        meta[sid] = {
            "sha256": h,
            "chars": len(text),
            "text_origin": origin,
            "fetched_at": prev.get("fetched_at") if prev.get("sha256") == h else datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
        ok += 1
    write_json(meta, meta_path)
    write_json({"gated": gated, "missing_text": missing}, OUT / "ingest_report.json")
    return stage_log("S1_ingest", len(sources), ok, len(gated) + len(missing), date_gated=len(gated), missing_text=missing)

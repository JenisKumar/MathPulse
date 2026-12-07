"""S2 Extract: one LLM read per source (cached) plus the S2b VADER baseline.

Writes out/s2_raw.jsonl: one line per extracted voice, with its claims, before quote checks.
"""
from __future__ import annotations

from .common import DATA, OUT, TEXT_DIR, log, read_csv, stage_log, write_jsonl
from .llm import ExtractionError, extract

_vader = None


def vader_score(text: str) -> tuple[int, float]:
    """Map VADER's compound score in [-1, 1] onto the -2..+2 scale."""
    global _vader
    if _vader is None:
        from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

        _vader = SentimentIntensityAnalyzer()
    c = _vader.polarity_scores(text)["compound"]
    bucket = 2 if c >= 0.6 else 1 if c >= 0.15 else 0 if c > -0.15 else -1 if c > -0.6 else -2
    return bucket, round(c, 4)


def run(offline: bool = True) -> dict:
    sources = read_csv(DATA / "sources.csv").to_dict("records")
    rows, failed, hits, n_src = [], [], 0, 0
    for s in sources:
        sid = s["source_id"]
        path = TEXT_DIR / f"{sid}.txt"
        if not path.exists():
            continue
        n_src += 1
        text = path.read_text(encoding="utf-8")
        try:
            ext, hit = extract(sid, text, offline)
        except ExtractionError as exc:
            log.error("%s", exc)
            failed.append(sid)
            continue
        hits += hit
        for i, v in enumerate(ext["voices"], start=1):
            voice_id = f"{sid}-V{i:02d}"
            claims = [{**c, "claim_id": f"{voice_id}-C{j}"} for j, c in enumerate(v["claims"], start=1)]
            b, comp = vader_score(" ".join(c["quote"] for c in claims))
            rows.append({**v, "voice_id": voice_id, "source_id": sid, "claims": claims,
                         "baseline_sentiment": b, "baseline_compound": comp})
    write_jsonl(rows, OUT / "s2_raw.jsonl")
    return stage_log("S2_extract", n_src, len(rows), len(failed), cache_hits=hits, failed_sources=failed)

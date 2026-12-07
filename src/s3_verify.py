"""S3 Verify quotes: every quote must be found in its source text, or it is dropped.

Both quote and text are normalised (NFKC, curly quotes, dashes, ellipsis, whitespace).
exact = normalised substring; near = rapidfuzz partial ratio >= threshold; else failed.
Offsets (char_start, char_end) index into the *normalised* source text.
A voice whose claims all fail is dropped. Writes out/voices_verified.jsonl and out/quote_check.json.
"""
from __future__ import annotations

import re
import unicodedata

from rapidfuzz import fuzz

from .common import OUT, TEXT_DIR, config, read_jsonl, stage_log, write_json, write_jsonl

_TRANS = str.maketrans({
    "‘": "'", "’": "'", "‚": "'", "‛": "'", "′": "'",
    "“": '"', "”": '"', "„": '"', "″": '"',
    "‐": "-", "‑": "-", "‒": "-", "–": "-", "—": "-", "−": "-",
    " ": " ", "…": "...",
})


def normalise(s: str) -> str:
    s = unicodedata.normalize("NFKC", s).translate(_TRANS)
    return re.sub(r"\s+", " ", s).strip()


def locate(quote: str, text_norm: str, threshold: float) -> tuple[str, int, int, float]:
    q = normalise(quote)
    if not q:
        return "failed", -1, -1, 0.0
    i = text_norm.find(q)
    if i >= 0:
        return "exact", i, i + len(q), 100.0
    al = fuzz.partial_ratio_alignment(q, text_norm)
    if al is not None and al.score >= threshold:
        return "near", al.dest_start, al.dest_end, round(al.score, 1)
    return "failed", -1, -1, round(al.score, 1) if al else 0.0


def run() -> dict:
    threshold = config()["verify"]["fuzzy_threshold"]
    raw = read_jsonl(OUT / "s2_raw.jsonl")
    texts: dict[str, str] = {}
    kept_voices, failures = [], []
    counts = {"exact": 0, "near": 0, "failed": 0}
    for v in raw:
        sid = v["source_id"]
        if sid not in texts:
            texts[sid] = normalise((TEXT_DIR / f"{sid}.txt").read_text(encoding="utf-8"))
        good = []
        for c in v["claims"]:
            check, a, b, score = locate(c["quote"], texts[sid], threshold)
            counts[check] += 1
            if check == "failed":
                failures.append({"claim_id": c["claim_id"], "quote": c["quote"], "best_score": score})
                continue
            good.append({**c, "quote_check": check, "char_start": a, "char_end": b, "match_score": score})
        if good:
            kept_voices.append({**v, "claims": good})
    write_jsonl(kept_voices, OUT / "voices_verified.jsonl")
    total = sum(counts.values())
    report = {**counts, "total": total, "failure_rate": round(counts["failed"] / total, 4) if total else 0.0,
              "threshold": threshold, "failures": failures}
    write_json(report, OUT / "quote_check.json")
    return stage_log("S3_verify", len(raw), len(kept_voices), len(raw) - len(kept_voices),
                     quotes_exact=counts["exact"], quotes_near=counts["near"], quotes_failed=counts["failed"])

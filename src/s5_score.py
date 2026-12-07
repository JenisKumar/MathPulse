"""S5 Score: deterministic credibility rubric (design section 7, RUBRIC.md).

Credibility is never an LLM opinion: it uses human-curated person fields, source fields and
the firsthand/hearsay flags. Voice score -> tier; claim score = voice score + domain match.
Writes out/voices.jsonl and out/claims.jsonl (the final, scored evidence).
"""
from __future__ import annotations

from .common import DATA, OUT, config, read_csv, read_jsonl, stage_log, truthy, write_jsonl


def tier_of(score: int) -> str:
    t = config()["credibility"]["tiers"]
    return "High" if score >= t["high"] else "Medium" if score >= t["medium"] else "Low"


def effective_class(person: dict) -> str:
    cfg = config()["credibility"]
    if cfg.get("require_human_verification") and not person.get("verified_by", "").strip():
        return "other"
    return person["person_class"]


def score_voice(person: dict, source: dict, voice: dict) -> tuple[int, dict[str, int]]:
    p = config()["credibility"]["points"]
    cls = effective_class(person)
    parts: dict[str, int] = {}
    if cls == "mathematician":
        parts["mathematician"] = p["mathematician"]
    elif cls == "adjacent_academic":
        parts["adjacent_academic"] = p["adjacent_academic"]
    if person.get("name", "").strip() and person.get("affiliation", "").strip():
        parts["identifiable"] = p["identifiable"]
    if truthy(source.get("editorial")):
        parts["editorial"] = p["editorial"]
    if voice.get("firsthand"):
        parts["firsthand"] = p["firsthand"]
    if voice.get("hearsay"):
        parts["hearsay"] = p["hearsay"]
    return sum(parts.values()), parts


def domain_match(person: dict, area: str | None) -> bool:
    if not area:
        return False
    areas = {a for a in person.get("math_areas", "").split(";") if a}
    if area == "whole_field":
        return effective_class(person) == "mathematician"
    return area in areas


def load_review() -> dict[str, dict]:
    """Human second-pass impact verdicts (data/review/impact_review.csv), keyed by claim_id.

    Blank area/activity keep the LLM value; impact 'none' records "reviewed, no verdict".
    """
    path = DATA / "review" / "impact_review.csv"
    if not path.exists():
        return {}
    return {r["claim_id"]: r for r in read_csv(path).fillna("").to_dict("records")}


def run() -> dict:
    people = {r["person_id"]: r for r in read_csv(DATA / "people.csv").to_dict("records")}
    sources = {r["source_id"]: r for r in read_csv(DATA / "sources.csv").to_dict("records")}
    dm_points = config()["credibility"]["points"]["domain_match"]
    voices_in = read_jsonl(OUT / "voices_resolved.jsonl")
    review = load_review()
    n_overrides = 0
    voices, claims = [], []
    for v in voices_in:
        person, source = people[v["person_id"]], sources[v["source_id"]]
        score, parts = score_voice(person, source, v)
        primary = source["source_type"] == "primary"
        tier = "primary" if primary else tier_of(score)
        cls = effective_class(person)
        claim_ids = []
        for c in v["claims"]:
            c = dict(c)
            c["impact_source"] = "llm" if c.get("impact") else None
            r = review.get(c["claim_id"])
            if r and not c.get("impact"):
                c["area"] = r["area"] or c.get("area")
                c["activity"] = r["activity"] or c.get("activity")
                if r["impact"] in ("impacted", "not_impacted"):
                    c["impact"], c["explicitness"] = r["impact"], r["explicitness"] or "implicit"
                    c["impact_source"] = "review"
                    n_overrides += 1
            dm = domain_match(person, c.get("area"))
            cscore = score + (dm_points if dm else 0)
            claims.append({
                "claim_id": c["claim_id"], "voice_id": v["voice_id"], "source_id": v["source_id"],
                "person_id": v["person_id"], "quote": c["quote"], "char_start": c["char_start"],
                "char_end": c["char_end"], "quote_check": c["quote_check"], "area": c.get("area"),
                "activity": c.get("activity"), "impact": c.get("impact"), "impact_source": c.get("impact_source"), "explicitness": c.get("explicitness", "explicit"),
                "domain_match": dm, "claim_score": cscore, "claim_tier": "primary" if primary else tier_of(cscore),
            })
            claim_ids.append(c["claim_id"])
        voices.append({
            "voice_id": v["voice_id"], "source_id": v["source_id"], "person_id": v["person_id"],
            "speaker_name": v["speaker_name"], "mode": v["mode"], "event_tag": v["event_tag"],
            "sentiment": v["sentiment"], "sentiment_target": v["sentiment_target"], "firsthand": v["firsthand"],
            "hearsay": v["hearsay"], "stance_summary": v["stance_summary"],
            "baseline_sentiment": v["baseline_sentiment"], "baseline_compound": v["baseline_compound"],
            "score": score, "tier": tier, "score_breakdown": parts, "person_class": cls,
            "is_mathematician": cls == "mathematician", "coi": truthy(person.get("coi")), "claim_ids": claim_ids,
        })
    write_jsonl(voices, OUT / "voices.jsonl")
    write_jsonl(claims, OUT / "claims.jsonl")
    tiers = {t: sum(1 for v in voices if v["tier"] == t) for t in ("High", "Medium", "Low", "primary")}
    return stage_log("S5_score", len(voices_in), len(voices), 0, claims=len(claims), tiers=tiers,
                     review_overrides=n_overrides)

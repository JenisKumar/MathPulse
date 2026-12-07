"""S6 Agree: hand-checked sample and agreement rates (design section 9).

The gold sample is drawn once with a fixed seed (about 13 mathematician + 12 other voices
for sentiment, 15 voices for claim tags) and written as a BLIND template: it carries the
source and speaker, never the LLM label. Two team members fill annotator_1 / annotator_2
independently, then reconcile into `gold`. This stage then reports:
  human-human, LLM-gold, VADER-gold : raw agreement, plain kappa on 3 classes,
                                      quadratically weighted kappa on the 5-point scale
  claims                            : micro-F1 on (area, activity, impact) triples per voice
LLM-vs-VADER on every voice is reported too, as a sanity check that needs no labels.
"""
from __future__ import annotations

import random

import pandas as pd
from sklearn.metrics import cohen_kappa_score

from .common import DATA, OUT, WEB_DATA, config, read_csv, read_json, read_jsonl, stage_log, write_csv, write_json

GOLD = DATA / "gold"
SENT_PATH = GOLD / "sentiment_gold.csv"
CLAIM_PATH = GOLD / "claims_gold.csv"


def three(x: int) -> int:
    return (x > 0) - (x < 0)


def sentiment_metrics(a: list[int], b: list[int]) -> dict:
    if len(a) < 2:
        return {"n": len(a), "status": "pending"}
    raw = sum(x == y for x, y in zip(a, b)) / len(a)

    def kappa(x, y, **kw):
        try:
            k = cohen_kappa_score(x, y, **kw)
            return None if pd.isna(k) else round(float(k), 3)
        except ValueError:
            return None

    return {
        "n": len(a),
        "raw_agreement": round(raw, 3),
        "raw_agreement_3class": round(sum(three(x) == three(y) for x, y in zip(a, b)) / len(a), 3),
        "kappa_3class": kappa([three(x) for x in a], [three(y) for y in b]),
        "kappa_quadratic_5pt": kappa(a, b, weights="quadratic", labels=[-2, -1, 0, 1, 2]),
        "status": "ok",
    }


def micro_f1(pred: dict[str, set], gold: dict[str, set]) -> dict:
    tp = sum(len(pred.get(k, set()) & g) for k, g in gold.items())
    fp = sum(len(pred.get(k, set()) - g) for k, g in gold.items())
    fn = sum(len(g - pred.get(k, set())) for k, g in gold.items())
    p = tp / (tp + fp) if tp + fp else 0.0
    r = tp / (tp + fn) if tp + fn else 0.0
    return {"n_voices": len(gold), "precision": round(p, 3), "recall": round(r, 3),
            "micro_f1": round(2 * p * r / (p + r), 3) if p + r else 0.0}


def build_templates(voices: list[dict], claims: list[dict]) -> None:
    g = config()["gold"]
    rng = random.Random(g["seed"])
    sources = {r["source_id"]: r for r in read_csv(DATA / "sources.csv").to_dict("records")}
    pool = [v for v in voices if v["tier"] != "primary"]
    maths = sorted((v for v in pool if v["is_mathematician"]), key=lambda v: v["voice_id"])
    other = sorted((v for v in pool if not v["is_mathematician"]), key=lambda v: v["voice_id"])
    k_m = min(g["mathematician_share"], len(maths))
    sample = rng.sample(maths, k_m) + rng.sample(other, min(g["sentiment_sample"] - k_m, len(other)))
    rows = [{"voice_id": v["voice_id"], "source_id": v["source_id"], "speaker_name": v["speaker_name"],
             "source_url": sources[v["source_id"]]["url"], "annotator_1": "", "annotator_2": "", "gold": "",
             "notes": ""} for v in sorted(sample, key=lambda v: v["voice_id"])]
    GOLD.mkdir(parents=True, exist_ok=True)
    if not SENT_PATH.exists():
        write_csv(pd.DataFrame(rows), SENT_PATH)
    with_tags = sorted({c["voice_id"] for c in claims if c["impact"]})
    claim_voices = rng.sample(with_tags, min(g["claim_sample"], len(with_tags)))
    vmap = {v["voice_id"]: v for v in voices}
    if not CLAIM_PATH.exists():
        write_csv(pd.DataFrame([{"voice_id": vid, "speaker_name": vmap[vid]["speaker_name"],
                                 "source_url": sources[vmap[vid]["source_id"]]["url"],
                                 "area": "", "activity": "", "impact": "", "annotator": ""}
                                for vid in sorted(claim_voices)]), CLAIM_PATH)


def export_review_tasks(voices: list[dict], claims: list[dict]) -> None:
    """Blind task list for the website's /annotate page (no LLM sentiment, stance or tags).

    Annotators see who spoke, where, and the verified verbatim quotes, then label in the browser
    and download a CSV that `python -m src.import_review` merges into data/gold/ and people.csv.
    """
    sources = {r["source_id"]: r for r in read_csv(DATA / "sources.csv").to_dict("records")}
    people = read_csv(DATA / "people.csv").fillna("").to_dict("records")
    vmap = {v["voice_id"]: v for v in voices}
    quotes: dict[str, list[str]] = {}
    for c in claims:
        quotes.setdefault(c["voice_id"], []).append(c["quote"])

    def task(vid: str) -> dict:
        v = vmap[vid]
        s = sources[v["source_id"]]
        return {"voice_id": vid, "speaker_name": v["speaker_name"], "source_id": v["source_id"],
                "source_title": s["title"], "source_url": s["url"], "date": s["date"],
                "quotes": quotes.get(vid, [])}

    sent = read_csv(SENT_PATH)
    cg = read_csv(CLAIM_PATH)
    cfg = config()
    payload = {
        "sentiment": [task(v) for v in sent.voice_id if v in vmap],
        "claims": [task(v) for v in dict.fromkeys(cg.voice_id) if v in vmap],
        "people": [{k: p[k] for k in ("person_id", "name", "affiliation", "person_class", "math_areas",
                                       "coi", "evidence_url", "verified_by")} for p in people],
        "taxonomy": {"areas": cfg["taxonomy"]["areas"], "activities": cfg["taxonomy"]["activities"],
                     "person_classes": cfg["taxonomy"]["person_classes"]},
    }
    WEB_DATA.mkdir(parents=True, exist_ok=True)
    write_json(payload, WEB_DATA / "review_tasks.json")


def _ints(series: pd.Series) -> list[int | None]:
    return [int(x) if str(x).strip().lstrip("-").isdigit() else None for x in series]


def run() -> dict:
    voices = read_jsonl(OUT / "voices.jsonl")
    claims = read_jsonl(OUT / "claims.jsonl")
    build_templates(voices, claims)
    export_review_tasks(voices, claims)
    vmap = {v["voice_id"]: v for v in voices}
    result: dict = {"llm_vs_vader_all": sentiment_metrics([v["sentiment"] for v in voices],
                                                         [v["baseline_sentiment"] for v in voices])}
    gold = read_csv(SENT_PATH)
    gold = gold[gold.voice_id.isin(vmap)]
    a1, a2, g = _ints(gold.annotator_1), _ints(gold.annotator_2), _ints(gold.gold)
    hh = [(x, y) for x, y in zip(a1, a2) if x is not None and y is not None]
    result["human_vs_human"] = sentiment_metrics([x for x, _ in hh], [y for _, y in hh])
    labelled = [(vid, gv) for vid, gv in zip(gold.voice_id, g) if gv is not None]
    result["llm_vs_gold"] = sentiment_metrics([vmap[v]["sentiment"] for v, _ in labelled], [gv for _, gv in labelled])
    result["vader_vs_gold"] = sentiment_metrics([vmap[v]["baseline_sentiment"] for v, _ in labelled],
                                                [gv for _, gv in labelled])
    result["gold_sample_size"] = int(len(gold))
    result["gold_labelled"] = len(labelled)
    result["gold_mathematicians"] = int(sum(vmap[v]["is_mathematician"] for v in gold.voice_id))

    cg = read_csv(CLAIM_PATH)
    cg = cg[(cg.impact.str.strip() != "") & cg.voice_id.isin(vmap)]
    gold_t: dict[str, set] = {}
    for r in cg.to_dict("records"):
        gold_t.setdefault(r["voice_id"], set()).add((r["area"] or None, r["activity"] or None, r["impact"]))
    pred_t: dict[str, set] = {}
    for c in claims:
        if c["impact"] and c["voice_id"] in gold_t:
            pred_t.setdefault(c["voice_id"], set()).add((c["area"], c["activity"], c["impact"]))
    result["claims_llm_vs_gold"] = micro_f1(pred_t, gold_t) if gold_t else {"status": "pending", "n_voices": 0}
    ann_path = GOLD / "annotators.json"
    result["annotators"] = read_json(ann_path) if ann_path.exists() else {}
    hh_path = OUT / "claims_human_human.json"
    result["claims_human_human"] = read_json(hh_path) if hh_path.exists() else {"status": "pending", "n_voices": 0}
    write_json(result, OUT / "agreement.json")
    return stage_log("S6_agree", len(voices), len(labelled), 0, gold_labelled=len(labelled))

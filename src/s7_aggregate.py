"""S7 Aggregate: register, R1 tables, R2 impact map, decision brief and the web bundle."""
from __future__ import annotations

import math
from datetime import datetime, timezone

import numpy as np
import pandas as pd

from .common import DATA, OUT, WEB_DATA, config, read_csv, read_json, read_jsonl, stage_log, truthy, write_csv, write_json
from .schemas import Bundle

CLASSES = ["mathematician", "adjacent_academic", "journalist", "industry", "other"]


# ------------------------------------------------------------------ helpers
def bootstrap_ci(values: list[float], weights: list[float] | None = None) -> tuple[float | None, float | None]:
    c = config()["r1"]
    if len(values) < 2:
        return None, None
    rng = np.random.default_rng(c["seed"])
    x = np.asarray(values, dtype=float)
    w = np.ones_like(x) if weights is None else np.asarray(weights, dtype=float)
    idx = rng.integers(0, len(x), size=(c["bootstrap_samples"], len(x)))
    means = (x[idx] * w[idx]).sum(axis=1) / w[idx].sum(axis=1)
    alpha = (1 - c["ci"]) / 2
    return round(float(np.quantile(means, alpha)), 3), round(float(np.quantile(means, 1 - alpha)), 3)


def wmean(values: list[float], weights: list[float] | None = None) -> float | None:
    if not values:
        return None
    w = weights or [1.0] * len(values)
    return round(sum(v * x for v, x in zip(values, w)) / sum(w), 3)


def reach_weight(reach: str) -> float:
    try:
        return math.log10(10 + float(reach))
    except (TypeError, ValueError):
        return 1.0


def in_event(v: dict, event: str) -> bool:
    return event == "all" or v["event_tag"] in (event, "both")


# ------------------------------------------------------------------ register
def build_register(sources: list[dict], voices: list[dict]) -> pd.DataFrame:
    tiers = config()["credibility"]["source_tier"]
    nv: dict[str, int] = {}
    for v in voices:
        nv[v["source_id"]] = nv.get(v["source_id"], 0) + 1
    rows = [{
        "source_id": s["source_id"], "title": s["title"], "author": s["author_name"],
        "public_affiliation": s["author_affiliation"], "url": s["url"], "date": s["date"],
        "credibility_tier": tiers[s["source_type"]], "source_type": s["source_type"], "platform": s["platform"],
        "paywalled": s["paywalled"], "event": s["event_tags"], "text_origin": s["text_origin"],
        "verified_voices": nv.get(s["source_id"], 0),
    } for s in sources]
    return pd.DataFrame(rows).sort_values(["date", "source_id"])


# ------------------------------------------------------------------ R1
def r1_cells(voices: list[dict], weights: dict[str, float]) -> list[dict]:
    pop = [v for v in voices if v["tier"] != "primary"]
    groups = {"everyone": lambda v: True,
              "mathematician": lambda v: v["is_mathematician"],
              "other": lambda v: not v["is_mathematician"]}
    groups.update({f"class:{c}": (lambda c: lambda v: v["person_class"] == c)(c) for c in CLASSES})
    cells = []
    for g, gf in groups.items():
        for tier in ("All", "High", "Medium", "Low"):
            for event in ("all", "openai_722", "alpoge_riemann"):
                for coi in ("with", "without"):
                    sel = [v for v in pop if gf(v) and (tier == "All" or v["tier"] == tier) and in_event(v, event)
                           and (coi == "with" or not v["coi"])]
                    vals = [v["sentiment"] for v in sel]
                    lo, hi = bootstrap_ci(vals)
                    cells.append({"group": g, "tier": tier, "event": event, "coi": coi, "n": len(sel),
                                  "mean": wmean(vals), "ci_low": lo, "ci_high": hi,
                                  "dist": {str(k): vals.count(k) for k in (-2, -1, 0, 1, 2)}})
    return cells


def r1_headline(voices: list[dict], weights: dict[str, float]) -> dict:
    out = {}
    for coi in ("with", "without"):
        pop = [v for v in voices if v["tier"] != "primary" and (coi == "with" or not v["coi"])]
        hm = [v for v in pop if v["is_mathematician"] and v["tier"] == "High"]
        w = [weights[v["source_id"]] for v in pop]
        ev = [v["sentiment"] for v in pop]
        out[coi] = {
            "everyone_unweighted": {"n": len(pop), "mean": wmean(ev), "ci": bootstrap_ci(ev)},
            "everyone_reach_weighted": {"n": len(pop), "mean": wmean(ev, w), "ci": bootstrap_ci(ev, w)},
            "high_tier_mathematicians": {"n": len(hm), "mean": wmean([v["sentiment"] for v in hm]),
                                         "ci": bootstrap_ci([v["sentiment"] for v in hm])},
            "other_all_tiers": {"n": sum(not v["is_mathematician"] for v in pop),
                                "mean": wmean([v["sentiment"] for v in pop if not v["is_mathematician"]])},
        }
    return out


# ------------------------------------------------------------------ R2
def r2_rows(claims: list[dict], voices: dict[str, dict], sources: dict[str, dict]) -> list[dict]:
    c = config()["r2"]
    tax = config()["taxonomy"]
    pool = [x for x in claims if x["impact"]
            and (c["include_primary"] or x["claim_tier"] != "primary")
            and (c["include_coi"] or not voices[x["voice_id"]]["coi"])]

    def strongest(cs: list[dict]) -> str | None:
        if not cs:
            return None
        key = lambda x: (x["claim_score"], x["explicitness"] == "explicit", sources[x["source_id"]]["date"])  # noqa: E731
        return max(cs, key=key)["claim_id"]

    def row(level: str, key: str, cs: list[dict], area=None, activity=None) -> dict:
        def srcs(tier: str, impact: str) -> int:
            return len({x["source_id"] for x in cs if x["claim_tier"] == tier and x["impact"] == impact})

        hi, hn = srcs("High", "impacted"), srcs("High", "not_impacted")
        k = c["min_high_sources"]
        if hi >= k and hn == 0:
            status = "impacted"
        elif hn >= k and hi == 0:
            status = "not_impacted"
        elif hi >= 1 and hn >= 1:
            status = "contested"
        else:
            status = "insufficient"
        return {"level": level, "key": key, "area": area, "activity": activity, "status": status,
                "thin_evidence": status != "insufficient" and max(hi, hn) < 2,
                "high_impacted_sources": hi, "high_not_impacted_sources": hn,
                "medium_impacted_sources": srcs("Medium", "impacted"),
                "medium_not_impacted_sources": srcs("Medium", "not_impacted"),
                "n_claims": len(cs), "strongest_claim_id": strongest(cs),
                "claim_ids": [x["claim_id"] for x in cs]}

    rows = [row("area", a, [x for x in pool if x["area"] == a], area=a) for a in tax["areas"]]
    rows += [row("activity", a, [x for x in pool if x["activity"] == a], activity=a) for a in tax["activities"]]
    for a in tax["areas"]:
        for b in tax["activities"]:
            cs = [x for x in pool if x["area"] == a and x["activity"] == b]
            if cs:
                rows.append(row("area_activity", f"{a}|{b}", cs, area=a, activity=b))
    return rows


# ------------------------------------------------------------------ decision brief
def pretty(key: str) -> str:
    return key.replace("|", " × ").replace("_", " ")


def build_brief(r2: list[dict], headline: dict) -> dict:
    h = headline["with"]
    hm, ev = h["high_tier_mathematicians"], h["everyone_unweighted"]
    lead = {"text": f"Loud vs credible: everyone averages {ev['mean']} (n={ev['n']}) on the -2..+2 scale; "
                    f"High-tier mathematicians average {hm['mean']} (n={hm['n']}).",
            "evidence_claim_ids": [], "keys": []}
    by = {(r["level"], r["key"]): r for r in r2}

    def bullet(r: dict, verb: str) -> dict:
        thin = " (thin evidence)" if r["thin_evidence"] else ""
        return {"text": f"{pretty(r['key']).capitalize()}: {verb}{thin}. {r['high_impacted_sources']} High-tier sources say "
                        f"impacted, {r['high_not_impacted_sources']} say not.",
                "evidence_claim_ids": [r["strongest_claim_id"]] if r["strongest_claim_id"] else [],
                "keys": [f"{r['level']}:{r['key']}"]}

    funder = [lead]
    funder += [bullet(r, "candidate investment area, credible voices agree it is impacted")
               for r in r2 if r["level"] in ("area", "activity") and r["status"] == "impacted"]
    funder += [bullet(r, "contested among credible voices, fund verification research")
               for r in r2 if r["level"] in ("area", "activity") and r["status"] == "contested"]
    dept = [bullet(by[("activity", a)], f"status {by[('activity', a)]['status'].replace('_', ' ')}")
            for a in ("refereeing", "verification", "publishing", "teaching", "careers_training") if ("activity", a) in by]
    edtech = [bullet(by[k], f"status {by[k]['status'].replace('_', ' ')}")
              for k in (("area", "math_education"), ("activity", "teaching")) if k in by]
    edtech += [bullet(r, f"status {r['status'].replace('_', ' ')}") for r in r2
               if r["level"] == "area_activity" and r["area"] == "math_education"]
    return {"funder": funder, "department": dept, "edtech": edtech}


# ------------------------------------------------------------------ run
def run() -> dict:
    cfg = config()
    sources = read_csv(DATA / "sources.csv").to_dict("records")
    people = read_csv(DATA / "people.csv").to_dict("records")
    voices = read_jsonl(OUT / "voices.jsonl")
    claims = read_jsonl(OUT / "claims.jsonl")
    smap = {s["source_id"]: s for s in sources}
    vmap = {v["voice_id"]: v for v in voices}
    weights = {s["source_id"]: reach_weight(s["reach"]) for s in sources}

    register = build_register(sources, voices)
    write_csv(register, OUT / "register.csv")
    write_csv(register[register.paywalled.str.lower() == "true"], OUT / "paywalled.csv")
    rejected = read_csv(DATA / "rejected.csv").to_dict("records")
    ingest = read_json(OUT / "ingest_report.json") if (OUT / "ingest_report.json").exists() else {}
    rejected += ingest.get("gated", [])
    write_csv(pd.DataFrame(rejected), OUT / "rejected_all.csv")

    cells = r1_cells(voices, weights)
    headline = r1_headline(voices, weights)
    write_csv(pd.DataFrame([{**c, **{f"n_{k}": v for k, v in c.pop("dist").items()}} for c in [dict(x) for x in cells]]),
              OUT / "r1_by_class_tier.csv")
    write_json(headline, OUT / "r1_headline.json")
    r2 = r2_rows(claims, vmap, smap)
    write_csv(pd.DataFrame([{k: v for k, v in r.items() if k != "claim_ids"} for r in r2]), OUT / "r2_matrix.csv")
    brief = build_brief(r2, headline)
    write_json(brief, OUT / "brief.json")

    # ---- bundle (validated against the pydantic contract)
    tiers = cfg["credibility"]["source_tier"]
    src_out = []
    meta_path = DATA / "text" / "_meta.json"
    meta = read_json(meta_path) if meta_path.exists() else {}
    for s in sources:
        src_out.append({**s, "editorial": truthy(s["editorial"]), "paywalled": truthy(s["paywalled"]),
                        "event_tags": [t for t in s["event_tags"].split(";") if t],
                        "reach": int(float(s["reach"])) if s["reach"].strip() else None,
                        "source_tier": tiers[s["source_type"]],
                        "text_sha256": meta.get(s["source_id"], {}).get("sha256"),
                        "voice_ids": [v["voice_id"] for v in voices if v["source_id"] == s["source_id"]]})
    ppl_out = []
    for p in people:
        vids = [v["voice_id"] for v in voices if v["person_id"] == p["person_id"]]
        sids = sorted({vmap[v]["source_id"] for v in vids} |
                      {s["source_id"] for s in sources if s["author_person_id"] == p["person_id"]})
        ppl_out.append({**p, "is_mathematician": p["person_class"] == "mathematician",
                        "is_org": "organisation" in (p["suggested_by"] + p["affiliation"]).lower(),
                        "math_areas": [a for a in p["math_areas"].split(";") if a], "coi": truthy(p["coi"]),
                        "source_ids": sids, "voice_ids": vids})
    qc = read_json(OUT / "quote_check.json")
    agreement = read_json(OUT / "agreement.json") if (OUT / "agreement.json").exists() else {}
    stats = {
        "sources": len(sources), "sources_with_voices": int((register.verified_voices > 0).sum()),
        "people": len(people), "voices": len(voices), "claims": len(claims),
        "voices_non_primary": sum(v["tier"] != "primary" for v in voices),
        "mathematician_voices": sum(v["is_mathematician"] and v["tier"] != "primary" for v in voices),
        "high_tier_voices": sum(v["tier"] == "High" for v in voices),
        "impact_claims": sum(1 for c in claims if c["impact"]),
        "rejected": len(rejected), "paywalled": int((register.paywalled.str.lower() == "true").sum()),
        "quotes_exact": qc["exact"], "quotes_near": qc["near"], "quotes_failed": qc["failed"],
        "events": cfg["events"],
    }
    bundle = Bundle(
        schema_version=cfg["version"], generated_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
        config={k: cfg[k] for k in ("llm", "verify", "credibility", "r1", "r2", "taxonomy")},
        stats=stats, sources=src_out, people=ppl_out, voices=voices, claims=claims, rejected=rejected,
        r1_cells=cells, r1_headline=headline, r2=r2, brief=brief, agreement=agreement,
        stage_log=read_json(OUT / "stage_log.json"),
        rubric={"points": cfg["credibility"]["points"], "tiers": cfg["credibility"]["tiers"],
                "source_tier": tiers},
    )
    data = bundle.model_dump(mode="json")
    write_json(data, OUT / "bundle.json")
    write_json(Bundle.model_json_schema(), OUT / "bundle.schema.json")
    WEB_DATA.mkdir(parents=True, exist_ok=True)
    write_json(data, WEB_DATA / "bundle.json")
    return stage_log("S7_aggregate", len(voices), len(r2), 0, r2_rows=len(r2),
                     r2_status={s: sum(r["status"] == s for r in r2 if r["level"] != "area_activity")
                                for s in ("impacted", "not_impacted", "contested", "insufficient")})

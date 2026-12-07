"""Merge the three curation slices (data/staging/{A,B,C}) into the canonical manual files.

data/sources.csv, data/people.csv, data/rejected.csv, data/manual_text/<sid>.txt and
data/extractions/<sid>.json. Run once after curation; later edits go to data/ directly.
"""
from __future__ import annotations

import json
import shutil

import pandas as pd

from .common import DATA, EXTRACTIONS_DIR, MANUAL_TEXT_DIR, log, read_csv, setup_logging, write_csv

STAGING = DATA / "staging"
SOURCE_COLS = ["source_id", "title", "url", "date", "platform", "source_type", "editorial", "event_tags",
               "paywalled", "text_origin", "reach", "author_person_id", "author_name", "author_affiliation", "notes"]
PEOPLE_COLS = ["person_id", "name", "affiliation", "person_class", "math_areas", "coi", "evidence_url",
               "suggested_by", "bio_50w", "verified_by"]


def _merge_people(frames: list[pd.DataFrame]) -> pd.DataFrame:
    merged: dict[str, dict] = {}
    for df in frames:
        for row in df.to_dict("records"):
            pid = row["person_id"].strip()
            if pid not in merged:
                merged[pid] = row
                continue
            cur = merged[pid]
            for k, v in row.items():
                if not str(cur.get(k, "")).strip() and str(v).strip():
                    cur[k] = v
            # union of areas; any slice flagging a conflict of interest wins
            areas = {a for a in (cur["math_areas"] + ";" + row["math_areas"]).split(";") if a}
            cur["math_areas"] = ";".join(sorted(areas))
            if str(row["coi"]).lower() == "true":
                cur["coi"] = "true"
    return pd.DataFrame(merged.values())[PEOPLE_COLS]


def main() -> None:
    setup_logging()
    groups = sorted(p.name for p in STAGING.iterdir() if p.is_dir())
    sources = pd.concat([read_csv(STAGING / g / "sources.csv") for g in groups])[SOURCE_COLS]
    rejected = pd.concat([read_csv(STAGING / g / "rejected.csv").assign(slice=g) for g in groups])
    rejected = rejected.drop_duplicates(subset=["url"])
    people = _merge_people([read_csv(STAGING / g / "people.csv") for g in groups])

    # Organisation authors (e.g. OpenAI) need a row so voices resolve; they are never mathematicians.
    for _, s in sources.iterrows():
        pid = s["author_person_id"]
        if pid and pid not in {"multiple", "various"} and pid not in set(people.person_id):
            people.loc[len(people)] = {
                "person_id": pid, "name": s["author_name"], "affiliation": s["author_affiliation"],
                "person_class": "other", "math_areas": "", "coi": "true" if pid in {"openai", "anthropic"} else "false",
                "evidence_url": s["url"], "suggested_by": "merge_staging (organisation author)",
                "bio_50w": f"Organisation account: {s['author_name']}. Listed as the author of source {s['source_id']}; "
                           "organisations are never classed as mathematicians.",
                "verified_by": "",
            }
            log.info("added organisation author %s", pid)

    MANUAL_TEXT_DIR.mkdir(parents=True, exist_ok=True)
    EXTRACTIONS_DIR.mkdir(parents=True, exist_ok=True)
    for g in groups:
        for f in (STAGING / g / "text").glob("*.txt"):
            shutil.copy(f, MANUAL_TEXT_DIR / f.name)
        for f in (STAGING / g / "extractions").glob("*.json"):
            obj = json.loads(f.read_text(encoding="utf-8"))
            (EXTRACTIONS_DIR / f.name).write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    write_csv(sources.sort_values("source_id"), DATA / "sources.csv")
    write_csv(people.sort_values("person_id"), DATA / "people.csv")
    write_csv(rejected[["url", "title", "reason", "slice"]], DATA / "rejected.csv")
    log.info("merged %d sources, %d people, %d rejected from slices %s", len(sources), len(people), len(rejected), groups)


if __name__ == "__main__":
    main()

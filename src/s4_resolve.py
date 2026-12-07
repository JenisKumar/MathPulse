"""S4 Resolve people: attach each voice to a human-curated row in data/people.csv.

Matching is on an accent- and case-folded name. Unknown speakers are written to
out/people_todo.csv with OpenAlex identity *suggestions* (online runs only, cached in
cache/api/); a human confirms them by adding a row to data/people.csv. Suggestions never
classify anyone (design principle P1).
"""
from __future__ import annotations

import json
import time

import pandas as pd

from .common import CACHE, DATA, OUT, fold_name, log, read_csv, read_jsonl, sha256, stage_log, write_csv, write_jsonl


def openalex_suggest(name: str, offline: bool) -> str:
    path = CACHE / "api" / f"openalex_{sha256(name)[:16]}.json"
    if path.exists():
        data = json.loads(path.read_text())
    elif offline:
        return ""
    else:
        import httpx

        time.sleep(1.0)
        try:
            r = httpx.get("https://api.openalex.org/authors", params={"search": name, "per-page": 3}, timeout=20)
            r.raise_for_status()
            data = r.json()
        except Exception as exc:  # noqa: BLE001 - suggestions are optional
            log.warning("OpenAlex lookup failed for %s: %s", name, exc)
            return ""
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data))
    out = []
    for a in data.get("results", [])[:3]:
        inst = (a.get("last_known_institutions") or [{}])[0].get("display_name", "?") if a.get("last_known_institutions") else "?"
        out.append(f"{a.get('display_name')} ({inst}; works={a.get('works_count')}; {a.get('id')})")
    return " | ".join(out)


def run(offline: bool = True) -> dict:
    people = read_csv(DATA / "people.csv")
    index = {fold_name(n): pid for n, pid in zip(people.name, people.person_id)}
    voices = read_jsonl(OUT / "voices_verified.jsonl")
    resolved, todo = [], {}
    for v in voices:
        pid = index.get(fold_name(v["speaker_name"]))
        if pid is None:
            todo.setdefault(v["speaker_name"], []).append(v["voice_id"])
            continue
        resolved.append({**v, "person_id": pid})
    rows = [{"name": n, "voice_ids": ";".join(ids), "openalex_suggestions": openalex_suggest(n, offline)}
            for n, ids in sorted(todo.items())]
    write_csv(pd.DataFrame(rows, columns=["name", "voice_ids", "openalex_suggestions"]), OUT / "people_todo.csv")
    write_jsonl(resolved, OUT / "voices_resolved.jsonl")
    return stage_log("S4_resolve", len(voices), len(resolved), len(voices) - len(resolved), unresolved=sorted(todo))

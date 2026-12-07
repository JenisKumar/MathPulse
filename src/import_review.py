"""Merge hand-check CSVs downloaded from the website's /annotate page.

    python -m src.import_review review_member-c.csv review_member-d.csv
    python -m src.run s5 s6 s7

Sentiment: the first two distinct annotators fill annotator_1 / annotator_2 in
data/gold/sentiment_gold.csv. Where they agree, `gold` is set; disagreements are printed and
left blank to be reconciled by discussion (edit `gold` by hand), as the design requires.
Claims: the first annotator's triples replace the blank template rows in data/gold/claims_gold.csv
(a second annotator is reported as human-human micro-F1 on the triples).
People: "confirm" fills verified_by in data/people.csv; "change" also sets person_class.
Existing non-blank values are never overwritten unless --force is given.
"""
from __future__ import annotations

import argparse
import sys

import pandas as pd

from .common import DATA, read_csv, setup_logging, log, write_csv, write_json, OUT
from .s6_agree import CLAIM_PATH, SENT_PATH, micro_f1


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+")
    ap.add_argument("--force", action="store_true", help="overwrite existing labels")
    args = ap.parse_args(argv)
    setup_logging()
    df = pd.concat([read_csv(f) for f in args.files], ignore_index=True).fillna("")
    annotators = list(dict.fromkeys(a for a in df.annotator if a.strip()))
    if not annotators:
        log.error("no annotator names in the files")
        return 1
    log.info("annotators: %s", ", ".join(annotators))

    # sentiment
    sent = read_csv(SENT_PATH).fillna("")
    s = df[df.kind == "sentiment"]
    for slot, who in zip(("annotator_1", "annotator_2"), list(dict.fromkeys(s.annotator))[:2]):
        labels = dict(zip(s[s.annotator == who].id, s[s.annotator == who].label))
        for i, r in sent.iterrows():
            if r.voice_id in labels and (args.force or not str(r[slot]).strip()):
                sent.at[i, slot] = labels[r.voice_id]
    disagree = []
    for i, r in sent.iterrows():
        a, b = str(r.annotator_1).strip(), str(r.annotator_2).strip()
        if a and b and (args.force or not str(r.gold).strip()):
            if a == b:
                sent.at[i, "gold"] = a
            else:
                disagree.append((r.voice_id, r.speaker_name, a, b))
    write_csv(sent, SENT_PATH)
    sent_ann = list(dict.fromkeys(a for a in s.annotator if a.strip()))
    if sent_ann:
        write_json({"annotator_1": sent_ann[0], "annotator_2": sent_ann[1] if len(sent_ann) > 1 else "",
                    "files": [str(f).rsplit("/", 1)[-1] for f in args.files]}, DATA / "gold" / "annotators.json")
    if False:
        write_json({"annotator_1": annotators[0], "annotator_2": annotators[1] if len(annotators) > 1 else "",
                "files": [str(f) for f in args.files]}, DATA / "gold" / "annotators.json")
    log.info("sentiment: %d with both labels, %d gold, %d to reconcile",
             int(((sent.annotator_1 != "") & (sent.annotator_2 != "")).sum()), int((sent.gold != "").sum()), len(disagree))
    for d in disagree:
        print(f"  reconcile {d[0]} ({d[1]}): {d[2]} vs {d[3]}  -> set `gold` in {SENT_PATH.relative_to(DATA.parent)}")

    # claims
    c = df[df.kind == "claims"]
    if len(c):
        first = c[c.annotator == annotators[0]]
        cg = read_csv(CLAIM_PATH).fillna("")
        done = set(cg[cg.impact != ""].voice_id) if not args.force else set()
        keep = cg[cg.voice_id.isin(done) | ~cg.voice_id.isin(set(first.id))]
        new = pd.DataFrame([{"voice_id": r.id, "speaker_name": "", "source_url": "", "area": r.area, "activity": r.activity,
                             "impact": r.impact, "annotator": r.annotator}
                            for r in first.itertuples() if r.id not in done])
        if len(new):
            meta = cg.drop_duplicates("voice_id").set_index("voice_id")
            new["speaker_name"] = new.voice_id.map(meta.speaker_name)
            new["source_url"] = new.voice_id.map(meta.source_url)
        cg = pd.concat([keep, new], ignore_index=True).sort_values("voice_id")
        write_csv(cg, CLAIM_PATH)
        log.info("claims: %d tag rows from %s", len(new), annotators[0])
        if len(annotators) > 1:
            def triples(who):
                t: dict[str, set] = {}
                for r in c[c.annotator == who].itertuples():
                    t.setdefault(r.id, set())
                    if r.impact != "none":
                        t[r.id].add((r.area or None, r.activity or None, r.impact))
                return t
            t1, t2 = triples(annotators[0]), triples(annotators[1])
            both = {k: v for k, v in t1.items() if k in t2}
            hh = micro_f1({k: t2[k] for k in both}, both)
            write_json(hh, OUT / "claims_human_human.json")
            log.info("claims human-human micro-F1: %s", hh)

    # people
    p = df[df.kind == "people"]
    if len(p):
        people = read_csv(DATA / "people.csv").fillna("")
        n = 0
        for r in p.itertuples():
            m = people.person_id == r.id
            if not m.any():
                continue
            i = people.index[m][0]
            if args.force or not people.at[i, "verified_by"].strip():
                people.at[i, "verified_by"] = r.annotator
                if r.label == "change" and r.person_class:
                    people.at[i, "person_class"] = r.person_class
                n += 1
        write_csv(people, DATA / "people.csv")
        log.info("people: %d verified (%d of %d now have verified_by)", n,
                 int((people.verified_by != "").sum()), len(people))
    print("next: python -m src.run s5 s6 s7   (then rebuild the website)")
    return 0


if __name__ == "__main__":
    sys.exit(main())

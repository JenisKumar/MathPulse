"""MathPulse pipeline runner.

    python -m src.run all --offline        # rebuild everything from cache, zero network calls
    python -m src.run all                  # allow fetching new sources / LLM calls / OpenAlex hints
    python -m src.run s5 s6 s7             # rerun selected stages (e.g. after changing the rubric)
"""
from __future__ import annotations

import argparse
import sys

from . import s1_ingest, s2_extract, s3_verify, s4_resolve, s5_score, s6_agree, s7_aggregate
from .common import TEXT_DIR, log, setup_logging

ORDER = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"]


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("stages", nargs="+", help="'all' or any of " + " ".join(ORDER))
    ap.add_argument("--offline", action="store_true", help="never touch the network")
    args = ap.parse_args(argv)
    setup_logging()
    stages = ORDER if "all" in args.stages else [s.lower() for s in args.stages]

    if "s1" in stages and not any((TEXT_DIR.parent / "manual_text").glob("*.txt")) and args.offline:
        # Source texts are not committed (copyright). A fresh clone rebuilds from the
        # committed, already-verified out/voices_resolved.jsonl instead.
        log.warning("no local source texts: skipping S1-S3, reusing committed out/voices_resolved.jsonl")
        stages = [s for s in stages if s not in ("s1", "s2", "s3", "s4")]

    runners = {
        "s1": lambda: s1_ingest.run(offline=args.offline),
        "s2": lambda: s2_extract.run(offline=args.offline),
        "s3": s3_verify.run,
        "s4": lambda: s4_resolve.run(offline=args.offline),
        "s5": s5_score.run,
        "s6": s6_agree.run,
        "s7": s7_aggregate.run,
    }
    for s in stages:
        runners[s]()
    return 0


if __name__ == "__main__":
    sys.exit(main())

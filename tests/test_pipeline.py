"""Unit tests for the deterministic parts of the pipeline, plus bundle integrity checks."""
import json

import pytest

from src.common import OUT, fold_name
from src.s1_ingest import event_gate
from src.s3_verify import locate, normalise
from src.s5_score import score_voice, tier_of
from src.s6_agree import micro_f1, sentiment_metrics
from src.s7_aggregate import r2_rows
from src.schemas import Bundle

PROF = {"name": "A Prof", "affiliation": "Some University", "person_class": "mathematician", "math_areas": "number_theory"}
JOURNALIST = {"name": "A Writer", "affiliation": "A Newspaper", "person_class": "journalist", "math_areas": ""}
SOCIAL = {"name": "A Poster", "affiliation": "Somewhere", "person_class": "other", "math_areas": ""}
BLOG = {"editorial": "false"}
NEWS = {"editorial": "true"}
PLAIN = {"firsthand": False, "hearsay": False}


# ---------------------------------------------------------------- rubric: worked examples from the design doc
def test_professor_blogging_scores_4_high():
    s, _ = score_voice(PROF, BLOG, PLAIN)
    assert s == 4 and tier_of(s) == "High"


def test_professor_in_editorial_venue_scores_5():
    assert score_voice(PROF, NEWS, PLAIN)[0] == 5


def test_journalist_own_opinion_in_news_scores_2_medium():
    s, _ = score_voice(JOURNALIST, NEWS, PLAIN)
    assert s == 2 and tier_of(s) == "Medium"


def test_identifiable_social_account_scores_1_low():
    s, _ = score_voice(SOCIAL, BLOG, PLAIN)
    assert s == 1 and tier_of(s) == "Low"


def test_hearsay_penalty_and_firsthand_bonus():
    assert score_voice(PROF, BLOG, {"firsthand": True, "hearsay": False})[0] == 5
    assert score_voice(PROF, BLOG, {"firsthand": False, "hearsay": True})[0] == 2


# ---------------------------------------------------------------- quote verification
def test_normalise_quotes_dashes_whitespace():
    assert normalise("“It’s  —\nfine”") == "\"It's - fine\""


def test_locate_exact_near_failed():
    text = normalise("The proof is long. It’s against the spirit of mathematics to keep secrets.")
    assert locate("It's against the spirit of mathematics to keep secrets.", text, 95)[0] == "exact"
    assert locate("Its against the spirit of mathematics to keep secrets.", text, 95)[0] == "near"
    assert locate("Mathematics is over and computers have won.", text, 95)[0] == "failed"


# ---------------------------------------------------------------- date gate and names
def test_date_gate_rejects_predating_sources():
    assert event_gate({"event_tags": "alpoge_riemann", "date": "2026-11-19"}).startswith("predates")
    assert event_gate({"event_tags": "openai_722;alpoge_riemann", "date": "2026-10-07"}) is None


def test_fold_name_accents():
    assert fold_name("Levent Alpöge") == fold_name("levent alpoge")


# ---------------------------------------------------------------- agreement metrics
def test_sentiment_metrics_perfect_agreement():
    m = sentiment_metrics([-2, -1, 0, 1, 2], [-2, -1, 0, 1, 2])
    assert m["raw_agreement"] == 1.0 and m["kappa_quadratic_5pt"] == 1.0


def test_micro_f1():
    gold = {"v1": {("a", "b", "impacted")}, "v2": {("c", None, "not_impacted")}}
    pred = {"v1": {("a", "b", "impacted")}, "v2": {("c", None, "impacted")}}
    assert micro_f1(pred, gold)["micro_f1"] == 0.5


# ---------------------------------------------------------------- R2 rules
def _claim(cid, sid, area, impact, tier="High"):
    return {"claim_id": cid, "voice_id": "v" + cid, "source_id": sid, "area": area, "activity": None,
            "impact": impact, "claim_tier": tier, "claim_score": 5, "explicitness": "explicit"}


def test_r2_status_rules():
    claims = [_claim("1", "s1", "combinatorics", "impacted"), _claim("2", "s2", "combinatorics", "impacted"),
              _claim("3", "s1", "number_theory", "impacted"), _claim("4", "s2", "number_theory", "not_impacted"),
              _claim("5", "s1", "analysis_pde", "impacted")]
    voices = {"v" + c["claim_id"]: {"coi": False} for c in claims}
    sources = {"s1": {"date": "2026-10-07"}, "s2": {"date": "2026-10-08"}}
    rows = {r["key"]: r for r in r2_rows(claims, voices, sources) if r["level"] == "area"}
    assert rows["combinatorics"]["status"] == "impacted"
    assert rows["number_theory"]["status"] == "contested"
    assert rows["analysis_pde"]["status"] == "insufficient"


# ---------------------------------------------------------------- bundle integrity (traceability, P2)
@pytest.mark.skipif(not (OUT / "bundle.json").exists(), reason="run the pipeline first")
def test_bundle_valid_and_traceable():
    b = Bundle.model_validate(json.loads((OUT / "bundle.json").read_text()))
    vids = {v.voice_id for v in b.voices}
    pids = {p.person_id for p in b.people}
    sids = {s.source_id for s in b.sources}
    for c in b.claims:
        assert c.voice_id in vids and c.person_id in pids and c.source_id in sids
        assert c.quote_check in ("exact", "near") and c.char_end > c.char_start
    for r in b.r2:
        if r.strongest_claim_id:
            assert r.strongest_claim_id in r.claim_ids

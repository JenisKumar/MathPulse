# MathPulse

**An evidence-based read of how mathematicians react to AI-generated research mathematics.**
HCLTech AI Hackathon · IIT Jodhpur · 07 December 2026 · use case *Future of Mathematics in the World of AI*.

> *Do the credible voices say the same thing as the loud ones?* A research funder, a mathematics
> department and an ed-tech company should invest on the former, not the latter.

MathPulse analyses public commentary on **OpenAI's 06-Oct-2026 release of 722 AI-generated
manuscripts** and **Levent Alpöge's 20-Nov-2026 claimed (G)RH proof**. It is an offline, reproducible
pipeline plus a static website. The pipeline attributes every opinion to an identified person and scores
credibility with a deterministic rubric. It uses an LLM only to *read*: to extract voices, verbatim
quotes, sentiment and impact tags. Every number on the site traces back to a quote, a source and a person.

## Results at code freeze

| | n | mean sentiment (−2…+2) | 90% CI |
|---|---:|---:|---|
| Everyone, unweighted | 87 | +0.32 | [+0.09, +0.54] |
| Everyone, reach-weighted | 87 | +0.34 | [+0.08, +0.57] |
| **High-tier mathematicians** | 57 | **+0.42** | [+0.14, +0.68] |
| Non-mathematicians, all tiers | 29 | +0.14 | |
| High-tier mathematicians, **without COI voices** | 51 | +0.24 | |

**R2, by distinct High-tier sources.**
- **Impacted:** verification (15), logic & formal methods (9), careers & training (9), publishing (8), conjecture (3), combinatorics, analysis & PDE, geometry & topology, applied & computational (2 each).
- **Contested:** proof (21 vs 2), number theory (19 vs 3), whole field (16 vs 1), refereeing (1 vs 1, thin).
- **Insufficient evidence:** teaching, mathematics education, algebra, probability & statistics.

Impact tags come from the LLM extraction plus a second-pass review of the 70 quotes it left untagged
(`data/review/impact_review.csv`: 28 impacted, 2 not impacted, 40 no verdict, each with a rationale).
Every claim carries `impact_source` (`llm` or `review`).

The full tables, the drill-down and the decision brief are on the site. Corpus: 47 sources (45 with
verified voices), 78 rejected with reasons, 76 people and organisations, 90 voices and 185 quotes, of
which 185/185 verified verbatim.

## Quick start

```bash
# 1. pipeline (Python 3.11+)
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python -m src.run all --offline        # rebuilds out/ and web/src/data/bundle.json, zero network calls
.venv/bin/python -m pytest -q                    # rubric, quote checks, R2 rules, bundle traceability

# 2. website (Node 20+)
cd web && npm install
npm run build                                    # validates bundle.json against the Zod contract, static export to web/out
npm start                                        # serves web/out on http://localhost:3000
npm test                                         # Vitest unit tests
PW_CHANNEL=chrome npm run e2e                    # Playwright smoke tests (uses installed Chrome)
```

Source texts are **not committed** (copyright): `data/manual_text/` and `data/text/` are git-ignored.
On a fresh clone, `--offline` skips S1–S4 and rebuilds S5–S7 from the committed, already-verified
`out/voices_resolved.jsonl`. With the texts present, every stage reruns from the committed LLM cache
(`cache/llm/`). To use the Claude API for new sources, set `llm.provider: anthropic` in `config.yaml` and
put `ANTHROPIC_API_KEY` in `.env` (see `.env.example`).

To change a judgement call, such as the definition of *mathematician*, rubric points, R2 thresholds or the
COI treatment, edit `config.yaml` or `data/people.csv` and run `python -m src.run s5 s6 s7`.

## Architecture

```
data/sources.csv, people.csv, rejected.csv   (human-curated register, built before analysis)
      │
S1 ingest   → data/text/<sid>.txt + sha256        date gate, robots.txt, 1 req/s
S2 extract  → cache/llm/<hash>.json, out/s2_raw   one LLM read per source, temp 0, pydantic schema; VADER baseline
S3 verify   → out/voices_verified, quote_check    NFKC/quote/dash normalisation; exact or fuzzy ≥95, else dropped
S4 resolve  → out/voices_resolved, people_todo    match to people.csv; OpenAlex hints only, humans confirm
S5 score    → out/voices.jsonl, claims.jsonl      deterministic rubric → High / Medium / Low / primary
S6 agree    → out/agreement.json                  gold sample (blind template), κ, QWK, micro-F1
S7 aggregate→ out/register.csv, r1_*, r2_matrix, brief.json, bundle.json (+ JSON Schema)
      │
web/ (Next.js static export)  ← bundle.json, Zod-validated at build time (drift fails the build)
```

| Path | What |
|---|---|
| `config.yaml` | events, LLM provider, thresholds, rubric points, taxonomy (design principle P5) |
| `src/` | pipeline stages `s1`–`s7`, `schemas.py` (pydantic contract), `llm.py` (cached wrapper), `prompts/extract_v1.md` |
| `data/sources.csv` | source register input: id, title, URL, date, platform, type, editorial, events, paywall, author |
| `data/people.csv` | people with class, MSC areas, COI, evidence URL (zbMATH / Genealogy / OpenAlex / faculty), 50-word bio |
| `data/rejected.csv` | rejected or suspicious sources with reasons |
| `data/extractions/` | agent-produced extractions (S2 input when `llm.provider: agent`) |
| `data/gold/` | blind gold-sample templates for the hand check |
| `out/register.csv` | **published source register** (title, author, affiliation, URL, date, credibility tier) |
| `out/r1_by_class_tier.csv`, `out/r1_headline.json` | R1 tables (class × tier × event × COI, bootstrap CIs) |
| `out/r2_matrix.csv` | R2 per area, per activity, and area × activity, with the strongest quote id |
| `out/brief.json`, `out/bundle.json` | decision brief and the website contract |
| `web/` | MathPulse Web: Overview, R1, R2, R3 (network + linked pages + hover bios), Brief, Register |

Documentation: [RUBRIC.md](RUBRIC.md) · [REPORT.md](REPORT.md) · [FAILED_ATTEMPTS.md](FAILED_ATTEMPTS.md)

## Agreement sample

**Status at freeze: labelled by AI, not by humans.** No team member was free to annotate before 16:30, so
the 25-voice sentiment sample and the 15-voice claim sample were labelled by two independent Claude
Sonnet annotators. Both were blind: they saw only the speaker, the source and the verified quotes, never
the extraction model's labels. Claude Code settled the 4 sentiment disagreements, with a reason in
`notes`. Their CSVs are in `data/gold/raw/`.

| Comparison (n = 25) | Raw 5-pt | Raw 3-class | κ 3-class | QWK 5-pt |
|---|---|---|---|---|
| Annotator 1 vs annotator 2 | 0.84 | 0.88 | 0.82 | 0.91 |
| Extraction LLM vs reconciled gold | 0.64 | 0.80 | 0.69 | 0.90 |
| VADER baseline vs gold | 0.32 | 0.48 | 0.19 | 0.24 |

Claim tags, micro-F1 on (area, activity, impact): LLM vs gold 0.52; annotator 1 vs 2 0.37 (15 voices).
Because every label here comes from a Claude model, these figures measure consistency between models,
not human validity. They do show clearly that VADER fails on hedged academic prose. To replace them with
human labels:

`data/gold/sentiment_gold.csv` holds 25 voices (13 mathematicians, 12 others, seed 7), and
`data/gold/claims_gold.csv` holds 15 voices for claim tags. The sample is **blind**: annotators see the
speaker, the source and the verified quotes, never the LLM's label.

1. Delete `data/gold/sentiment_gold.csv`, `claims_gold.csv` and `annotators.json`, and run `python -m src.run s6` to recreate the blank templates.
2. Two members who did not write the prompt each open the site's **Hand check** page (`/annotate/`, works
   on a phone over the shared Wi-Fi link), enter their name and label the three tabs: sentiment (25),
   claim tags (15) and people (confirm each person's class against the evidence link). Labels are saved
   in the browser as you go; **Download CSV** when done.
3. `python -m src.import_review review_a.csv review_b.csv` fills `annotator_1`/`annotator_2`, sets `gold`
   where they agree, prints the disagreements to reconcile by discussion (edit `gold`), writes claim tags
   and fills `verified_by` in `data/people.csv`.
4. `python -m src.run s5 s6 s7` and rebuild the site. The Register page then shows human–human, LLM–gold
   and VADER–gold agreement (raw, κ 3-class, quadratic-weighted κ) and claim micro-F1 (human–human and
   LLM–gold). Until then, only the LLM-vs-VADER comparison is shown.

## People verification

The people records were built by a research agent; every evidence URL was opened when the record was
made. A second AI pass (Claude Sonnet) then checked all 76 classes against the rubric's definition. It
re-opened 5 evidence pages and judged the other 71 from the record. Result: 75 confirmed, and Franka
Waaldijk changed from adjacent academic to **mathematician**, because her own page lists a 1996
mathematics PhD. The checker also proposed reclassifying Miroslav Olšák, but its only evidence was
OpenAlex, so he stays an adjacent academic. `verified_by` records "AI checker (Claude Sonnet)": under
design principle P1 a team member should still confirm, which the Hand check page's People tab makes
quick. Setting
`credibility.require_human_verification: true` makes unverified people score as `other`. Items flagged
for review:
- Calegari's and Buzzard's blog bylines.
- Tao's reported unpaid advisory role.
- Buzzard's compute grant.
- Pagano's visiting post at DeepMind.
- Buckmaster's collaboration with Alpöge.
- AGMAI's independence.
- Affiliations taken from OpenAlex (Chow, Olšák, Ahle).

## Open items for judges

- **Mathematician definition:** see `RUBRIC.md`.
- **COI treatment:** COI voices are reported with and without.
- **Sentiment target:** the development as a whole.
- **Events:** joint versus separate (both toggles are provided).
- **Primary sources:** excluded from sentiment.
- **Paywalled items:** counted only through their public text.
- **"Contested" status:** it fires with a single dissenting High-tier source (e.g. proof: 19 vs 1). This follows the rule in the design document, and the counts are always shown.

## Team contributions

Team: **Jenis**, **Gaurushi** and **Jeetu**. The design's four roles (A–D) were split across three people.

- **Jenis (Data, A, and Insight, D):** Built the source register and the ingest stage, including the event date gate, the paywall and terms-of-use handling, and the rejected list with reasons. Curated the primary, video and news slice and the forum, arXiv and society slice. Kept the register complete with no blank fields, ran the gold-sample protocol and the agreement metrics (S6), built the R1/R2 aggregation and decision brief (S7) and the Next.js website, and wrote the README and REPORT.md.
- **Gaurushi (Credibility, B):** Resolved people against zbMATH Open, the Mathematics Genealogy Project, OpenAlex and faculty pages, and wrote the 50-word bios. Designed the deterministic rubric, including domain match and the COI flag, and implemented S5 scoring. Wrote RUBRIC.md and its unit tests.
- **Jeetu (NLP, C):** Wrote the extraction prompt, the pydantic schema and the cached, provider-agnostic LLM wrapper. Implemented verbatim quote verification (S3) and the VADER baseline. Tracked the quote-failure rate.

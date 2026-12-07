# MathPulse credibility rubric

Credibility is **never an LLM opinion**. It is computed deterministically per *voice* (one person's
stated view in one source) by `src/s5_score.py` from human-curated person fields (`data/people.csv`),
source fields (`data/sources.csv`) and the firsthand/hearsay flags. All points and thresholds live in
`config.yaml` (`credibility:`), so a judge can change a rule and rerun `python -m src.run s5 s6 s7`.

## Voice score

| Factor | Points | Field used |
|---|---:|---|
| Verified mathematician | +3 | `people.person_class = mathematician` |
| Verified adjacent academic (CS, physics, logic, PhD students, …) | +2 | `person_class = adjacent_academic` |
| Identifiable (name + public affiliation) | +1 | `people.name`, `people.affiliation` non-empty |
| Editorial venue (edited outlet, journal, society statement) | +1 | `sources.editorial = true` |
| First-hand (speaker says they read / checked the work) | +1 | extraction flag `firsthand` |
| Domain match (claim is in the speaker's own MSC area) | +1 | claim level, `claim.area ∈ people.math_areas` |
| Hearsay only (relays others' views) | −2 | extraction flag `hearsay` |
| Conflict of interest (employed/funded by OpenAI or Anthropic, collaborator) | 0, **flagged** | `people.coi` |

**Tiers:** High ≥ 4 · Medium 2–3 · Low ≤ 1. Claim tier uses voice score + domain match.
**Primary** sources (OpenAI's announcement and repository, Alpöge's own note) form a separate
`primary` tier and are excluded from sentiment. Conflict-of-interest voices are reported **with and
without** (toggle on the R1 page; `r1_headline.without`).

**Mathematician (default definition):** PhD in mathematics (Mathematics Genealogy Project) or at least
three MSC-coded papers on zbMATH Open, and currently active in mathematical research or teaching.
Organisations are never mathematicians. Doctoral students are `adjacent_academic`.

## Worked examples (unit-tested in `tests/test_pipeline.py`)

- A named mathematics professor blogging: 3 + 1 = **4, High**.
- The same professor quoted in an editorial venue: **5**; on a claim in their own area: **6**.
- A journalist's own opinion in a news outlet: 1 + 1 = **2, Medium**.
- An identifiable social account: **1, Low** (kept as a "loud" voice).
- Anonymous posts are rejected at registration (`data/rejected.csv`, reason `anonymous`).

## Source tier (shown next to the voice tier, problem-statement vocabulary)

primary → High (primary) · expert commentary → High · reporting → Medium–High · identifiable social accounts / forums → Low.

## R2 status rules (distinct High-tier sources)

| Status | Rule |
|---|---|
| Impacted | ≥ 2 High sources say impacted, 0 say not |
| Not impacted | ≥ 2 High sources say not impacted, 0 say impacted |
| Contested | ≥ 1 High source on each side |
| Insufficient | otherwise |

`r2.min_high_sources` can be lowered to 1; such cells are labelled *thin evidence*. Medium-tier counts
are shown greyed but never change a status. The strongest quote per cell has the highest claim score,
tie-broken by explicitness, then recency.

"""Pydantic models: the LLM extraction contract (S2) and the web bundle contract (S7).

The bundle models are exported as JSON Schema (out/bundle.schema.json) so the website's
Zod validation is checked against the same contract and the two sides cannot drift.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

Area = Literal[
    "number_theory", "combinatorics", "algebra_algebraic_geometry", "analysis_pde", "geometry_topology",
    "probability_statistics", "logic_formal_methods", "applied_computational", "math_education", "whole_field",
]
Activity = Literal["conjecture", "proof", "verification", "refereeing", "teaching", "publishing", "careers_training"]
Impact = Literal["impacted", "not_impacted"]
EventTag = Literal["openai_722", "alpoge_riemann", "both"]
PersonClass = Literal["mathematician", "adjacent_academic", "journalist", "industry", "other"]
Tier = Literal["High", "Medium", "Low", "primary"]


# ---------------------------------------------------------------- S2: extraction contract
class ExtractedClaim(BaseModel):
    model_config = ConfigDict(extra="forbid")
    quote: str = Field(description="Verbatim substring of the source text, 1-3 sentences")
    area: Optional[Area] = None
    activity: Optional[Activity] = None
    impact: Optional[Impact] = None
    explicitness: Literal["explicit", "implicit"] = "explicit"


class ExtractedVoice(BaseModel):
    model_config = ConfigDict(extra="forbid")
    speaker_name: str
    mode: Literal["authored", "quoted", "interviewed"]
    event_tag: EventTag
    sentiment: int = Field(ge=-2, le=2)
    sentiment_target: str
    firsthand: bool
    hearsay: bool
    stance_summary: str
    claims: list[ExtractedClaim] = Field(min_length=1)


class Extraction(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source_id: str
    voices: list[ExtractedVoice]


# ---------------------------------------------------------------- S7: bundle contract
class SourceOut(BaseModel):
    source_id: str
    title: str
    url: str
    date: str
    platform: str
    source_type: Literal["primary", "expert", "reporting", "social"]
    source_tier: str
    editorial: bool
    event_tags: list[str]
    paywalled: bool
    text_origin: str
    reach: Optional[int] = None
    author_person_id: str
    author_name: str
    author_affiliation: str
    notes: str = ""
    text_sha256: Optional[str] = None
    voice_ids: list[str] = []


class PersonOut(BaseModel):
    person_id: str
    name: str
    affiliation: str
    person_class: PersonClass
    is_mathematician: bool
    is_org: bool
    math_areas: list[str]
    coi: bool
    evidence_url: str
    suggested_by: str
    bio_50w: str
    verified_by: str
    source_ids: list[str] = []
    voice_ids: list[str] = []


class ClaimOut(BaseModel):
    claim_id: str
    voice_id: str
    source_id: str
    person_id: str
    quote: str
    char_start: int
    char_end: int
    quote_check: Literal["exact", "near"]
    area: Optional[str] = None
    activity: Optional[str] = None
    impact: Optional[str] = None
    impact_source: Optional[Literal["llm", "review"]] = None
    explicitness: str
    domain_match: bool
    claim_score: int
    claim_tier: Tier


class VoiceOut(BaseModel):
    voice_id: str
    source_id: str
    person_id: str
    speaker_name: str
    mode: str
    event_tag: str
    sentiment: int
    sentiment_target: str
    firsthand: bool
    hearsay: bool
    stance_summary: str
    baseline_sentiment: int
    baseline_compound: float
    score: int
    tier: Tier
    score_breakdown: dict[str, int]
    person_class: str
    is_mathematician: bool
    coi: bool
    claim_ids: list[str]


class R1Cell(BaseModel):
    group: str
    tier: str
    event: str
    coi: str
    n: int
    mean: Optional[float]
    ci_low: Optional[float]
    ci_high: Optional[float]
    dist: dict[str, int]


class R2Row(BaseModel):
    level: Literal["area", "activity", "area_activity"]
    key: str
    area: Optional[str] = None
    activity: Optional[str] = None
    status: Literal["impacted", "not_impacted", "contested", "insufficient"]
    thin_evidence: bool
    high_impacted_sources: int
    high_not_impacted_sources: int
    medium_impacted_sources: int
    medium_not_impacted_sources: int
    n_claims: int
    strongest_claim_id: Optional[str]
    claim_ids: list[str]


class BriefBullet(BaseModel):
    text: str
    evidence_claim_ids: list[str]
    keys: list[str] = []


class Bundle(BaseModel):
    schema_version: str
    generated_at: str
    config: dict
    stats: dict
    sources: list[SourceOut]
    people: list[PersonOut]
    voices: list[VoiceOut]
    claims: list[ClaimOut]
    rejected: list[dict]
    r1_cells: list[R1Cell]
    r1_headline: dict
    r2: list[R2Row]
    brief: dict[str, list[BriefBullet]]
    agreement: dict
    stage_log: dict
    rubric: dict

# MathPulse: report

**1. Approach.** We curated 47 public sources about OpenAI's 06-Oct-2026 release of 722 manuscripts and Alpöge's 20-Nov-2026 (G)RH claim, and rejected 78 with reasons. Opinions are measured on *voices* (the person speaking), not articles. An LLM extracts each voice's sentiment, impact tags and verbatim quotes. Every quote is mechanically verified against the source text. A deterministic rubric then assigns credibility tiers. R1 compares everyone with High-tier mathematicians; R2 tags areas and activities by distinct High-tier sources.

**2. Tools.** Python (pydantic, pandas, rapidfuzz, vaderSentiment, scikit-learn, httpx, trafilatura) and the Claude API behind a provider-agnostic, hash-cached wrapper. The website uses Next.js, TypeScript, Tailwind, ECharts, Cytoscape.js, TanStack Table, Radix and Zod.

**3. Constraints.** The build window was 6.5 hours. We did not scrape behind logins. Paywalled sources were used through abstracts only. One video has no transcript. The build machine had no API key.

**4. Assumptions.** A "mathematician" holds a mathematics PhD or has three or more zbMATH papers, and is currently active. Organisations are never mathematicians. Primary sources are excluded from sentiment. Conflict-of-interest voices are reported both with and without.

**5. Top design decisions.** Voices, not articles. Humans decide who counts; the LLM only reads what they said. Quotes must verify verbatim. A deterministic rubric with domain match and a COI flag. An offline, cached, configuration-driven pipeline.

**6. AI-assistant use.** Claude Code scaffolded the code, ran the corpus search, and produced the extractions with the documented prompt and schema. We verified this work with 185/185 mechanical quote checks, unit tests of the rubric examples, and human review of people records. Gold sentiment labels are by humans only.

**7. Prior work.** We drew on stance-detection and credibility literature, the VADER baseline, Cohen's κ, and MSC 2020.

**8. Failed attempts.** No Anthropic announcement exists. Some sites returned rate limits or 403s. VADER disagrees with the LLM labels (QWK 0.40). See FAILED_ATTEMPTS.md.

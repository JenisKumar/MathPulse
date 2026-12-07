# MathPulse: report

**1. Approach.** We curated 47 public sources about OpenAI's 06-Oct-2026 release of 722 manuscripts and Alpöge's 20-Nov-2026 (G)RH claim, and rejected 78 with reasons. We measure *voices* (the person speaking), not articles. An LLM extracts each voice's sentiment, impact tags and verbatim quotes. Quotes are mechanically verified; a deterministic rubric assigns credibility tiers. R1 compares everyone with High-tier mathematicians; R2 tags areas and activities by distinct High-tier sources.

**2. Tools.** Python (pydantic, pandas, rapidfuzz, vaderSentiment, scikit-learn, httpx, trafilatura) and Claude behind a cached, provider-agnostic wrapper. Website: Next.js, TypeScript, ECharts, Cytoscape.js and Zod.

**3. Constraints.** 6.5-hour build. We did not scrape behind logins. Paywalled sources: abstracts only. One video has no transcript. The build machine had no API key.

**4. Assumptions.** A "mathematician" holds a mathematics PhD or has three or more zbMATH papers, and is currently active. Organisations are never mathematicians. Primary sources are excluded from sentiment. Conflict-of-interest voices are reported both with and without.

**5. Top design decisions.** Voices, not articles. Humans decide who counts; the LLM only reads what they said. Quotes must verify verbatim. A deterministic rubric with domain match and a COI flag. An offline, cached, configuration-driven pipeline.

**6. AI-assistant use.** Claude Code scaffolded the code, searched the corpus, produced the extractions and reviewed 70 untagged claims. Quotes passed 185/185 mechanical checks. No human annotators were free before the freeze, so two blind, independent Claude Sonnet annotators labelled the 25-voice gold sample (κ 0.82, 3-class) and an AI re-checked every person's class (5 evidence pages re-opened). LLM–gold agreement (QWK 0.90) therefore measures consistency between models, not human validity; the Hand check page lets people replace these labels.

**7. Prior work.** Stance-detection and credibility literature, VADER, Cohen's κ and MSC 2020.

**8. Failed attempts.** No Anthropic announcement exists. Some sites blocked fetching. VADER matches gold only 32% of the time (QWK 0.24). See FAILED_ATTEMPTS.md.

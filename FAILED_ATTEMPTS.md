# Failed attempts and dead ends (kept live during the hackathon)

| Time | What we tried | What happened | What we did instead |
|---|---|---|---|
| 12:05 | Looking for "Anthropic's announcement of Alpöge's claim" (named in the brief) | No such post on anthropic.com/news; AP and Nature report Anthropic did not comment; Quanta says "no official announcement". The only Anthropic Riemann page (Aug 2026) is an older, different result. | Registered Alpöge's own note (alpo.ge/remark.pdf, 20-Nov-2026) as the primary source A03; rejected the August page as *predates event*. |
| 12:10 | Transcript of the MoMath panel (YouTube voDtZqijetw) | Subtitles are disabled and there is no public transcript. | Kept in the register with `text_origin=manual_pending` (S1 counts it as missing text); needs a manual transcript. |
| 12:10 | Auto-captions for the "MIT Mathematician Who Verified Claude's Riemann Proof" podcast | Usable, but with transcription errors ("Entropic", "Lavant Apogee"). | Kept, because quotes are checked against the caption text as published; noted in `sources.csv`. |
| 12:15 | Fetching Gil Kalai's 7-Oct post and Gowers's 16-Oct post | The server rate-limited us (HTTP 429). | Listed in `data/rejected.csv` as *could not fetch*; candidates for a manual paste. |
| 12:15 | Science.org, Axios and X/Twitter | Automated access blocked, or login required. | Out of scope (no scraping behind logins); Nature/Quanta/SciAm/AP cover reporting. |
| 12:20 | Bluesky public search API | HTTP 403. | Social coverage comes from Hacker News and Mastodon only. |
| 12:20 | AMS / EMS / LMS / IMU / SIAM statements on either event | None found. | Organisational voices are AHM, AGMAI and Lean FRO/Mathlib (all `other`, never mathematicians). |
| 12:30 | LLM extraction through the API (`llm.provider: anthropic`) | No API key was available on the build machine. | Extraction done by a Claude Code research agent with the same prompt + pydantic schema (`llm.provider: agent`), cached under `cache/llm/`; S3 still verifies every quote mechanically. The API path is implemented and switches on with a key. |
| 12:35 | Using `author_person_id = multiple` for Hacker News / MathOverflow threads | Created a fake "person". | `merge_staging.py` skips placeholder ids; voices are attributed per commenter. |
| 12:40 | `brew install node` for the website | Homebrew resolved and downloaded dependencies very slowly on macOS 13. | Wrote the site while it installed, then built and tested it. |
| — | VADER as the sentiment model | Agrees with the LLM labels only 31% of the time on the 5-point scale (QWK 0.40, κ 0.17 on 3 classes). It misreads hedged academic prose. | Kept only as the reported baseline (design §8). |

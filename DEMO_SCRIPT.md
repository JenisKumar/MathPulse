# MathPulse: demo script (about 10 minutes + Q&A)

**Setup before you start:** open the site (`cd web && npx serve out`, or the shared Wi-Fi link) on the **Overview** page. Have the GitHub repo open in a second tab.
**Speakers:** A = Data, B = Credibility, C = NLP, D = Insight. Swap names in as needed.
Lines in *italics* are what to click; everything else is what to say.

---

## 1. The problem (D, 45 s)

> "On 6 October OpenAI released 722 AI-generated maths manuscripts. On 20 November Levent Alpöge claimed a proof of the Riemann Hypothesis made with Claude. The internet exploded with opinions.
>
> A research funder, a maths department or an ed-tech company has to decide where to invest. They need to know how *mathematicians* are reacting, not just whoever is loudest. Our question is simple: **do the credible voices say the same thing as the loud ones?**"

## 2. Our approach in one breath (D, 45 s)

*Scroll to the "Method" card on the Overview page.*

> "MathPulse is an offline, reproducible evidence pipeline with a website on top. Five steps: **Curate, Attribute, Read, Weigh, Decide.**
>
> Two design decisions matter most:
> 1. **Voices, not articles.** A Quanta article may quote three mathematicians. We measure each person's opinion, not the journalist's byline.
> 2. **Humans decide *who*, the AI only reads *what*.** The AI extracts quotes and sentiment. It never decides who is a mathematician or how credible anyone is. A fixed rulebook does that."

## 3. The data (A, 1 min)

*Open **Register**.*

> "We built the source register before any analysis: **47 real sources**, each with title, author, affiliation, URL, date and a credibility tier.
>
> They range from OpenAI's announcement and Alpöge's own note, to the two YouTube items from the brief, to Quanta, Nature, Scientific American and AP, to blogs by Tao, Calegari, Buzzard and Harris, to MathOverflow, Hacker News and Mastodon.
>
> We **rejected 78 sources**, each with a reason: anonymous, content farm, AI rewrite, login-walled, or written before the event. *Scroll to the rejected table.* Paywalled articles such as Nature are used through their public abstract only and listed as sources to read in full."

## 4. Reading and verifying (C, 1 min)

*Go to **R2 Impact**, then click the strongest quote in the "Verification" row (Andrew Sutherland).*

> "For each source, the language model extracts every voice: who spoke, a sentiment from −2 to +2, the area of maths, the activity (proof, verification, refereeing, teaching…) and whether they say it's impacted.
>
> AI can misquote, so **every quote is machine-checked word for word against the source text**. Here is Sutherland's quote with its exact character position in the podcast transcript. If a quote doesn't match, it is dropped. **185 out of 185 quotes passed.**
>
> We also ran VADER, a standard sentiment tool, as a baseline. It agrees with our labels only 31% of the time, because it can't read hedged academic language like 'impressive, but…'. That's why the hard part isn't the sentiment model."

## 5. Credibility, the hard part (B, 1.5 min)

*Stay on the claim page and point at the "Credibility score" line. Then open **Register → rubric**.*

> "Credibility is never an AI opinion. It's a fixed points table:
> - mathematician **+3**, adjacent academic **+2**;
> - named with an affiliation **+1**, edited venue **+1**;
> - read the work themselves **+1**, talking about their own field **+1**;
> - only repeating others **−2**.
>
> **4 or more is High.** Sutherland scores 6: mathematician, identifiable, firsthand, own field.
>
> A *mathematician* means a maths PhD or at least three maths papers, and still active. We confirmed each person on zbMATH Open, the Mathematics Genealogy Project, OpenAlex or a faculty page. Organisations are never mathematicians.
>
> **Conflicts of interest** are flagged and never hidden. Alpöge works at Anthropic. Every result can be shown with and without such voices."

## 6. R1: sentiment by author class (D, 1.5 min)

*Go to **Overview**, point at the headline chart, then open **R1 Sentiment**.*

> "The headline: **everyone averages +0.32. High-tier mathematicians average +0.42. Non-mathematicians average just +0.14.** So the credible voices are *more* positive than the crowd, not less.
>
> *Click "Exclude" under Conflict of interest.* Remove conflict-of-interest voices and mathematicians drop to **+0.24**, still positive but more cautious. That is exactly the nuance a funder needs.
>
> Every cell has its sample size, its distribution, and a 90% confidence interval from 2,000 resamples. *Scroll to the voices table.* Every row links to the verified quote."

## 7. R2: what is affected (D, 1 min)

*Go to **R2 Impact**.*

> "For each area and activity, we count distinct **High-credibility sources**:
> - **Impacted:** verification (15 sources), logic and formal methods, careers and training, publishing.
> - **Contested:** proof (21 vs 2), number theory and the field as a whole. The design rule marks a row contested on any credible dissent, and we show the counts so you can judge. Refereeing is contested on thin evidence (1 vs 1): Dan Romik argues the refereeing bar hasn't changed.
> - **Insufficient evidence:** teaching and mathematics education. Credible voices are simply silent there, which is itself a finding for an ed-tech company.
>
> The AI left 70 quotes without an impact verdict, so we ran a second review pass over all 70 with Claude Code and logged a reason for each. That added 28 impacted and our first 2 *not impacted* verdicts.
>
> Every row links to its strongest quote. *Click the heatmap to drill into an area.*"

## 8. R3: navigation (B, 45 s)

*Open **R3 Sources & People**. Hover over a node, then hover over a name in the table.*

> "Here's every person and every source as a network. Hover to see connections, click to open a page. *Hover over Terence Tao:* every name on the site shows a **50-word bio** with an evidence link. You can move person → source → co-quoted person → quote and back."

## 9. Decision brief (D, 30 s)

*Open **Decision brief**.*

> "This is generated by rules from R1 and R2, so every bullet links to its evidence. For **funders**: verification and formal methods are the safe investment, and proof is the place to fund checking research. For **departments**: publishing and careers are changing. For **ed-tech**: credible mathematicians haven't said anything about teaching yet."

---

## 10. What failed and how we fixed it (A and C, 2 min)

> "Not everything worked first time. We kept a live log, FAILED_ATTEMPTS.md. Here are the highlights."

**Data problems (A)**

| What failed | How we fixed it |
|---|---|
| The brief mentions "Anthropic's announcement" of Alpöge's claim, but **none exists**. AP and Nature say Anthropic didn't comment. | Used Alpöge's own posted note (remark.pdf) as the primary source and rejected an older, unrelated Anthropic page. |
| OpenAI's repo now says **736 manuscripts, not 722**. | Registered the current version and recorded the difference. |
| The MoMath YouTube talk has **subtitles disabled**. | Kept it in the register as "text pending", so it adds no voices rather than invented ones. |
| The podcast's auto-captions mis-spell names ("Lavant Apogee"). | Kept the captions as published; quotes are checked against that exact text. |
| **Kalai's and Gowers's blogs refused our requests** (rate limits). Science, Axios, X and Bluesky were blocked or behind logins. | No scraping behind logins, per our rules. Listed them as "could not fetch" and used other public sources. |
| **No AMS, EMS, LMS or SIAM statement** exists on either event. | Used the groups that did comment (AHM, AGMAI, Lean FRO), classed as organisations, never as mathematicians. |
| Content farms and AI-rewritten copies showed up in search. | Rejected with reasons: 78 in total. |

**Pipeline and engineering problems (C)**

| What failed | How we fixed it |
|---|---|
| **No LLM API key** on the build machine. | A Claude Code agent did the reading with the *same* prompt and schema. Results are cached, quotes are still machine-verified, and a key switches it to the API with one setting. |
| Forum threads created a **fake person called "multiple"**. | Merge step skips placeholders; each commenter becomes their own voice. |
| **Duplicate people** from different search slices (Tao, Buzzard…). | Merged rows; if any slice flagged a conflict of interest, the flag wins. |
| The LLM left **70 of 185 quotes untagged** for impact and almost never said "not impacted". | Second-pass review of all 70 with a logged reason each; 30 verdicts added, marked as review on the site. |
| **VADER** misreads academic hedging (31% agreement). | Kept only as a baseline, which proves why the hard part isn't the sentiment model. |
| We **can't publish full article texts** (copyright). | Texts stay local; a fresh clone rebuilds every result offline from the committed, already-verified quotes. |
| **Installing Node would take hours** on this macOS (no prebuilt package). | Installed the official Node binary after checking its checksum. |
| Website **type error** and **chart lines invisible in dark mode**. | Fixed; build, lint and tests pass. |
| Labelling the gold sample in raw CSVs was too slow. | Built a blind Hand check page with CSV export and an import command. |
| Playwright's Chromium doesn't run on macOS 13. | Ran the end-to-end tests in installed Chrome; both pass. |
| **Push to GitHub failed**: no credentials on the machine. | Logged in with the GitHub CLI, then pushed and merged the pull request. |

> "The point: every failure is logged, and none was hidden by padding data. A small, well-classified corpus beats a large, unclassified one."

## 11. Close (D, 20 s)

> "MathPulse answers the question with evidence: credible mathematicians are cautiously positive, more than the crowd. They agree verification and publishing are changing, they argue about proof and refereeing, and they're silent on teaching. Every number traces back to a verified quote, a source and a real person. Thank you."

---

## Q&A cheat sheet

| Likely question | Answer |
|---|---|
| *Who checked the labels?* | Honestly: two independent, blind Claude Sonnet annotators, because no team member was free before the freeze. We say so in the README and REPORT. The Hand check page *(show /annotate/)* lets humans redo it in about 15 minutes, and one command recomputes κ. |
| *How do you define a mathematician?* | A maths PhD (Genealogy Project) or at least 3 MSC-coded papers on zbMATH, and currently active. It's one rule in `config.yaml` / `RUBRIC.md`; change it and rerun stages S5–S7. |
| *Why trust the AI's labels?* | It only reads. Quotes are machine-verified, credibility comes from a fixed rulebook, and we compare it with a human-labelled sample (25 voices) and the VADER baseline. |
| *What's your agreement rate?* | On the 25-voice sample: annotators agree with each other 84% exactly (QWK 0.91); our extraction matches gold 80% on 3 classes (QWK 0.90); VADER only 32% (QWK 0.24). All annotators are AI, so this is consistency between models, not human validity. |
| *Why is proof "contested" at 19 vs 1?* | The design rule is "at least 1 High source on each side". We show the counts, and the threshold is configurable. It's on our list of open items for judges. |
| *Conflicts of interest?* | Flagged, never removed. Every R1 figure is shown with and without them. |
| *Only 47 sources?* | Deliberate: small, verified and complete. 78 more were rejected with reasons. |
| *Does the demo need the internet?* | No. It's a static site; the pipeline reruns from cache with zero network calls. |
| *How did you use AI assistants?* | Claude Code for scaffolding, corpus search and extraction, all disclosed in REPORT.md. Checked by quote verification, unit tests, and blind AI annotators whose agreement we report. |

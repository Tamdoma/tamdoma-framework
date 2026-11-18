# Browser-read process: blind notes, slot C

## Q1. Process

1. **Main session (smart) builds the job file:** capped phrase list (point 8), each a Google URL with the office `uule`, `hl`, `gl`, reusing the `check_url` form saved in DataForSEO raw answers. A script writes it.
2. **Haiku extractor, one agent, sequential.** Parallel agents shared one tab group and lost tabs. It opens each URL via claude-in-chrome, runs the fixed SERP JS, filters nothing, analyses nothing, and closes tabs it opened (pattern: `arch-discover-providers/subroutines/discovery/search-providers.md`, sequential reads).
3. **Killing the retype: data never passes through model output.** Each SERP JS appends its result to `localStorage` on the google.com origin (shared across search pages) and returns only a counter. A final JS step downloads the accumulated JSON as one Blob file; the main session moves it by Bash into the workspace. Fallback if downloads are refused: JS copies to clipboard, Bash writes the file. Zero transcription either way; which works is a two-minute pre-build test.
4. **Then the counting script, then the competitor filter by the smart model.** The script (pattern: `arch-create-ia/scripts/check-keyword-duplicates.ts`) parses, flags BLOCKED and thin answers, dedupes. The classifier marks actual competitors vs directories, Reddit, government. Only competitor pages enter the content stage: measured, 60 fetches become about 25-30, skipping most bot-check walls. Haiku must not filter; raw JSON lets the classifier redo the filter with no new reads.
5. **Content stage:** same extractor, approved pages only, one Blob download per page (cross-origin), script merges. Blocked is recorded as an outcome, never retried (pattern: `search-providers.md` outcome records).
6. **Estimate, from the measurements:** SERP stage falls from 156-198 s and ~30K output tokens to about 60-90 s and 2-4K tokens, about $0.005-0.01. Filtered content: about 2-3 min, about $0.01. Total about 4 min and $0.02 of Haiku, plus the smart model reading files as input only. Cheapest correct option measured.

## Q2. IP standing

7. **No primary source publishes a safe query number.** Google's "Unusual traffic" page (`better-than-training`, read 2026-11-15, https://support.google.com/websearch/answer/86640) gives no threshold; it offers a reCAPTCHA for a person to solve. Practitioner rate numbers are folklore. The budget is need-derived; stop rules are the protection.
8. **Budget: about 25 SERP reads per office area per run** (one phrase per service plus its main variant, plus tested geo pairs), each read once, sequential in one real browser. The measured pace, 13-16 s per search with no CAPTCHA in about 40 searches, is the pacing; no delay timers.
9. **Reuse before re-reading:** the job step skips any query plus location already saved earlier in the project (pattern: fingerprint reuse, `integrations/dataforseo/README.md`), killing run 1's accidental double batch. Reads are dated; only the classifier judges staleness.
10. **Stop rules.** First BLOCKED (`/sorry`, reCAPTCHA, consent wall) stops the batch to the operator. Only the operator solves a reCAPTCHA. No same-run retries of blocked queries. Competitor sites: one visit per unique page per process, sequential, approved only; bot-checked or extension-refused pages are never revisited that run.

## Q3. Framework fit

11. **Tool: claude-in-chrome**, per operator instruction and because it is the measured-working surface. Blepsis stays ignored for now. The saved JSON is the contract, so a later blepsis reader (pattern: `connectors/browser-automation`) can swap in without touching the classifier, after passing point 13's proof. Subroutine text lives with the first consumer, `arch-create-ia/subroutines/`, invoked before the PLB mapping steps.
12. **Hook: one narrow exception.** `pretool-personal-browser.ts` denies all subagent calls, and main-session extraction defeats the cheap split at $0.10 per search. The payload already carries `agent_type` (`hook-logger.ts`, `hookStdinData`): allow exactly one extractor agent type, defined from `.claude/agents/_template/agent.md`, Haiku-pinned, tools limited to claude-in-chrome, Bash and scratch writes. All other subagents stay denied. The main session dispatches it during `info-gathering`, beside the `business-info` read, and passes JSON paths into the IA handoff.

## Q4. Smallest proof

13. One unused office, 3 phrases (an obvious same-intent pair plus one distinct service), one sitting: extractor run vs the operator typing the same searches in the same Chrome. Pass: at least 7 of 8 shared organic hosts per phrase (the measured repeatability: 7.92 of 8 run-to-run, 8 of 8 vs main-session reads), compared by script. Fail: the subroutine does not ship and IA keeps the default page list.

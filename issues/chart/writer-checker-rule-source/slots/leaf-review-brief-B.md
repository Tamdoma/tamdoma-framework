# Leaf review brief: B

You are slot B. The operator answered the handoff review "1a | 2a |" (forks/paid-proof.md). A drafted seven leaf contracts. Review each one as the implementer who must build it, before anything is written to `issues/open/`.

Read first: `issues/chart/writer-checker-rule-source/CHART.md`, `forks/paid-proof.md` (Taken and Observations O1 to O12), and the two skill assets `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` (`## Leaf files`, `## Preflight and validation`) and `assets/standing-design.md`.

Drafts, one folder per leaf, each with `brief.md`, `design.md`, `readiness.yaml` (ignore `design.mid` and `_blocks/`, they are build parts):

`/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/6e4e833c-9a93-4791-a195-0acdf7e5cd9d/scratchpad/leaves/`

- `weave-recorder-session-limit` (prerequisite)
- `provider-ranking-contract`
- `page-brief-construction`
- `finding-remedy-records` (paid run, blocked by the prerequisite)
- `chrome-label-owner`
- `display-design-rule-owner`
- `satellite-writer-contract` (paid run, blocked by the prerequisite)

For each leaf, return only disagreements, each with evidence (file and function, or a free probe). Say "none" for a leaf with none. Check at least:

1. Every done-criterion: is it an observable result inside the leaf's ownership, can it be met with the owned surfaces and the stated dependencies, and does any criterion name a test file, a count of tests or sessions, or a `merge_checks` command? Does a live-run criterion name the changed model-facing input and the shared resource that forces serial sessions?
2. Every factual claim about code in a design (function names, what a function does, who reads a field). Mark each wrong one. Line numbers are not used on purpose.
3. A binding decision that has no home, or sits in the wrong leaf. A cross-leaf promise with no owner that accepts it.
4. Anything an implementer would have to guess.

Points where A decided alone and wants your view, by leaf:

- Q1, `finding-remedy-records` criterion 7. The recorder removes its scratch consumer, so the brief and context a paid session was given are not kept (Observation O12). The prerequisite may add "the session limit and nothing else". A's answer: criteria 2 and 4 are shown free on the same planted input at the same commit, and the paid run proves the real repair converges. Is that sound, or does it leave a gap you would not accept?
- Q2, both paid leaves, criteria 8 and 10. No checked-in command re-renders a pinned site tree. A calls a throwaway call of `render-sites.ts` `runFrozenBundle` setup, not machinery, as site 2's `07-build/RERECORD.md` records. Agree? Is there a checked-in route A missed (`run-sites.ts --frozen-time`)?
- Q3, the session limits. Would a normal successful run of `--units site-1/chrome --max-sessions 3` and of `--units site-2/water-heater-installers --max-sessions 4` fit? Count the sessions the recorder launches on the success path from the code (baseline, create, repair, copy judgment). If the success path needs more, say how many. A must tell the operator and may not raise a limit alone.
- Q4, `satellite-writer-contract`, the raw-address check on home display text (`FIELD_CHECK_CODES` `RAW_URL_IN_TEXT`). A retires it with the body call site, after a trace of how a display field renders. Is that inside the operator's 4a, or a change to what blocks that the operator was not asked?
- Q5, `weave-recorder-session-limit`. The `GRANT` literal is renewed there and the argument is required. Does anything compare `GRANT` or `CAPTURE_COMMAND` with a saved `recording-meta.json`? Does a required argument break a caller A missed?
- Q6, `provider-ranking-contract`. A has function names and error texts, not a line-by-line comparison of the three holders. Correct what the design says the one function holds and what stays local.
- Q7, `page-brief-construction`. Which prep fields cannot be recomputed at verify? Is criterion 2 ("each plan-derived field has the value prep writes") fulfillable as written?
- Q8, `display-design-rule-owner` and `satellite-writer-contract`: the named overlaps with the open leaves under `issues/open/network-distinct-values/`. Is either a real dependency?
- Q9, the two grants in `readiness.yaml`: is any field wider than what the operator was shown (forks/paid-proof.md Taken)?

Rules: read and free local probes only. No paid call, no network call, no recorder run. Do not edit the drafts or any repo file. Write only your return file. Delete any temporary folder you create and say so.

Return file: `issues/chart/writer-checker-rule-source/slots/leaf-review-B.md`

When the file is written, run: hc send t3k "done B: issues/chart/writer-checker-rule-source/slots/leaf-review-B.md"

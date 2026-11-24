# Fork notes brief: merge-suite-truth / verify-load (slots B and C)

You are a consultant to chart door A (t1xr). Write blind notes for one fork. A and the other consultant work the same fork independently and see nothing of each other until all finish.

## Permitted context

- Operator words: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/INTAKE.md` section `## Source: operator 2026-11-23 /chart-issues`.
- Sources of this chart: same INTAKE.md, sections `## Source: Tamdoma/tamdoma-framework#849`, `#850`, `#851` (and `#798`, closed as delivered).
- Carries and locks: `forks/signposts.md` sections `## Taken` and `## Needs` (binding: 5a, 6a, 3a, 1a). `forks/split.md` `## Taken`. CHART.md `## Destination` and `## Fog`.
- Your own map and rebuttal in `slots/` stay yours to reuse. Do not read `slots/map-merged.md` beyond what you already read, and read no other `slots/verify-load-*` file.
- Live surface: the repo at HEAD, `issues/merge-attempts.jsonl`, `issues/verify-runs.jsonl`, the akrogon source (`readlink -f $(command -v akrogon)`).

## Question

What is the smallest change set that makes a framework merge verify go red only for a real product failure?

1. How is the property `verify-history-free.test.ts` protects proven once its nested `test:satellite-content` rerun and checkout copies go?
2. How does the existing lane limit (`TAMDOMA_VERIFY_JOBS`, `run-verify-stages.ts`) reach the merge verify, at what value, and what is measured on HEAD before and after (signpost 6a)?
3. Where does the #851 fix land: the one `capture-audit.ts` call site, the shared spawn helper, or every bare `bun` spawn in tests?
4. What, if anything, changes for #850 after measuring on HEAD?
5. Which akrogon-owned gaps (red logs lost with the leaf, `tested_top` absent on red rows, admission by host load) are filed as akrogon seeds, and does any leaf here depend on them?

## Note format

Per question, five parts: your pick with reason and cost; each rejected option with its reason; evidence with tier (`operator`, `practitioner`, `better-than-training`, `model-knowledge`), source (path:line, commit, log line, URL) and date read; pitfalls with what removes each (a part of the option, a charting probe, a leaf done-criterion, or a named operator step); any question you would ask that the fork does not. Removal before addition. No test as a fix beyond a done-criterion proof, no limit raise, no count proxy. At most 1800 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. No paid launches, live outside calls or full verify. Single focused test files are allowed.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/verify-load-<B or C>.md`, then run `hc send t1xr "done <B or C>: <return path>"`.

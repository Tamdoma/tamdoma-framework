# Fork: overflow and oversize

## Question
What exactly happens when injected context would exceed the 10 pages, how batches stay under it, where a large handoff goes, and what replaces the dead recovery rule?

## Carries
- delivery 3a (operator 2026-10-04): 10 page lines x 28,000 characters (JavaScript string length) = 280,000. Over the limit fails loudly at skill start with skill, route, size and limit. Commit test fails a route over or near the limit. Batch prep splits a batch before dispatch instead of failing at start.
- delivery 4a: each page rebuilds from live files, no snapshot.
- Operator: "what if the total knowledge that is required for a specific phase or subphase exceeds two hundred and eight thousand characters" → answered by fail-loud plus splitting the phase into routes.
- Operator: "You also need to make sure that everything loads in order if it gets split into pages."
- routeless 5a: a routeless blueprint phase is refused at handoff validation.
- Host: a non-zero `!` exit aborts the skill invocation (map M5). stderr joins stdout in `!` output (map pitfall).

## Sub-questions
- K2 Fail-loud contract: exit code, message, where printed, which page detects it, how the orchestrator reports it, and slot release on abort (batch-concurrency L2: occupancy released on SubagentStop).
- K3 Batch prep cap: where batch composition happens, how its injected size is computed before dispatch, the split rule, the margin, and what happens to one unit that alone exceeds the limit.
- K10 Handoff placement: the handoff is first in the output. Rule for a handoff that is larger than one page or than the limit.
- K9 Dead rule `skill-shape-contract.md:79` (`<!-- BEGIN INJECTED LIBRARIES -->`, never emitted): delete or replace.

## Round (2026-10-04)
Territory: slots/overflow-merged.md, rebuttals slots/overflow-rebuttal-B.md, -C.md.
- Q12 fail-loud: every page checks, refusal at handoff validation before dispatch, slot released by the existing failure hook (hook test plus live proof), no retry.
- Q13 batches: create refuse + prep re-plans with a size helper, repair code splits by size (recommended, A,C, B conditional) / code splits both (B) / refuse only.
- Q14 handoff and long lines: no handoff rule, a line over a page fails, commit test for source lines.
- Q15 dead rule: delete, replace with the real contract.

## Answer
Operator 2026-10-04: "12a | 13a | 14a | 15a |"
- Q12 12a: one pure build function returns text or a typed error. Fit means the real pager returns at most 10 pages. Checked at handoff validation before dispatch (same home as routeless 5a) and again by every page line. Failure: exit 1, one stderr line with reason word (`context-over-limit`, `line-over-page`, `handoff-over-limit`, `unit-over-limit`), skill, route or batch, size, pages_needed, max_pages=10, no stdout. Slot released by the existing PostToolUseFailure path (`posttool-failure-skill.ts` → `skill-completion.ts`), proven by a hook test and one live run. Orchestrator reports and does not retry.
- Q13 13a: create, prep subroutines get a deterministic size-check helper (same builder) and regroup same-type units before writing the assignments file; `emitHandoffs` refuses any oversize batch before publishing (backstop). Repair, `batch-lane.ts` chunks by size as well as count, largest fitting prefix in stable order. No second runtime target. A single unit or shared handoff over the limit fails with its own reason and goes to the operator.
- Q14 14a: no handoff rule, it spans pages. A line over 28,000 fails (`line-over-page`), never hard-cut. Commit test: no injected source file has a line over a page.
- Q15 15a: delete the marker rule at `skill-shape-contract.md:79`, replace with the 10-page, ordered, loud-abort contract, and fix the "single `!` line" wording.
- Carried: limit and page size live in one place. Fog kept: design-variant-batch brief sizes (covered by unit-over-limit).

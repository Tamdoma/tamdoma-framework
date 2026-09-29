# Review B: sonnet-slot-group (check.review)

Base: `6a6903505f92c0dfa7490b336d9ceeae70b6a018`
Reviewed head: `d6106b859`
Diff: 41 files, +846/-164. No `AREA.md` in the diff. No `issues/` files on the branch. Blind review; peer review not read.

## Coverage checked

- D1/D2/AC1: pool shape exact, generator renders per-group pins, rerun byte-identical (verified by running it).
- D3/D4/AC2: `workerPoolCapacity` for create+repair, group-bound validation, exact error strings, absent `parallel_max` passes, unreadable-pool disable kept.
- D5/D6/AC3/AC4: 8 oracle entries with correct decisions, frozen map extended, `X2-A/E1` union, group check with missing-pool fallback; model/effort changes touch only the 3 workers plus 5 new slots.
- D8/AC6: cap counted inside the claim mutation after the occupied check, throw before record insert, pool value with fallback 5, signature unchanged.
- D10/AC7: mixed-group 5-admit/6th-refuse via real spawned pretool under one session ID with no-record assertion; occupied, wrong-group block, release paths; create+repair `parallel_max: 5` for both groups; T51-T53 lock the three findings. No mocks of units under test; error-string assertions are literal fixed references.
- D9/AC9: runner resolves slots from the committed pool, checker enforces `slot-group-mismatch` for batch and repair, guard scripts use per-run consumers. Live evidence in the report is complete: batch-lane `{"pass":true}` at head with slots 6-10 + Sonnet/high pins + revision match, guard 4/4 at head.
- D11/D12 honored: `effort-guard.ts` untouched, no env change, Opus fixtures intact, surgical checksums (2 files only), design exclusions hold (9 workers, parents, chart/history untouched).
- Stale-claim grep over `.claude/**/*.md` for pool-size wording: no matches.
- Live scripts and pool shape have no external doc pages beyond the updated header comments and the four edited docs, so no further documented behavior changed.

## Findings

### F1 (Fix): parallel.md lacks the session-cap wait rule from brief criterion 5

Brief criterion 5 requires: "A full compatible group or 5 active claims means wait." Step 4 of `parallel.md` now covers lowest-free-slot-in-group, full-group wait, and never-borrow, but says nothing about the 5-active-claims session cap. The cap refusal (`session <id> reached the slot claim cap of <n>` from `claimSlotDispatch`) is a distinct hook block from the occupied-slot block the runbook addresses, so an orchestrator hitting it has no instruction. One clause fixes it, e.g.: a hook block naming the session claim cap means wait for a running batch to finish.

Evidence: `git diff 6a6903505..d6106b859 -- .claude/workflow/orchestrator/parallel.md` (:103); grep for `claim cap` under `.claude/workflow/orchestrator/*.md` returns only that step with no cap mention.

### Nits

None.

## Verification evidence

- `bun run contracts:verify` at head: `contracts: ok` (pre-existing backlink warnings only).
- `bun test ./.claude/hooks/tests/skill-effort-pins.test.ts`: 5 pass, 0 fail.
- `bash make-batch-slots.sh` + `git diff --exit-code`: idempotent, tree left clean.
- Full-suite and live evidence accepted from the report (same head, complete logs and receipts).

## Verdict

`fix` (F1 only; all behavior and remaining criteria hold).
